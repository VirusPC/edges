#!/usr/bin/env python3
"""edges-observe, Langfuse backend, Manus Studio write side.

Out-of-band poller. Manus tasks run on Manus infrastructure, where no hook,
plugin, or OTel setting is available to the user, so this host reads the
account through the Manus API and writes finished turns to Langfuse over OTLP.

Each closed turn is one trace (`Manus Turn`): session id = task id, tool calls
and reasoning are child spans. Trace ids are deterministic (see `turns.py`),
so re-sending a turn does not create a second trace under a new id.

State: `~/.local/share/edges/observe/state/manus-langfuse.json` keeps, per
task, the id of the last event of the last exported turn. The next run asks
`task.listMessages` for events from that id again, so a turn that was open at
the end of the last poll is still complete when it closes later. The cursor
advances only over turns that were exported.

Environment: `MANUS_API_KEY` (and optional `MANUS_API_BASE_URL`,
`MANUS_API_HEADER`), `LANGFUSE_HOST` or `LANGFUSE_BASE_URL`,
`LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`. Never logged.

Exit codes: 0 nothing to do or all sent, 1 transient error (network, Manus
API, Langfuse 5xx), 2 missing or rejected key (Manus or Langfuse). State is
saved on every exit that reached the polling loop.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parent))

from manus_api import (  # noqa: E402
    ManusAuthError,
    ManusClient,
    ManusError,
    client_from_env,
    scan_tasks,
)
from manus_common import (  # noqa: E402
    dedupe_sorted,
    host_name,
    observe_root,
    read_json,
    task_activity_ms,
    write_json_atomic,
)
from otlp import langfuse_config, post_otlp  # noqa: E402
from turns import Turn, group_turns, turn_has_content, turn_otlp_payload, turn_trace_id  # noqa: E402

EXIT_OK = 0
EXIT_TRANSIENT = 1
EXIT_AUTH = 2
STATE_VERSION = 1
_MESSAGE_PAGE = 200


def parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Export closed Manus turns to Langfuse.")
    parser.add_argument("--lookback-hours", type=float, default=48.0, help="tasks active within this window")
    parser.add_argument("--state-file", default=None)
    parser.add_argument("--stale-pages", type=int, default=2)
    parser.add_argument("--max-tasks", type=int, default=500)
    parser.add_argument("--max-pages", type=int, default=200, help="message pages per task")
    parser.add_argument("--dry-run", action="store_true", help="print trace ids; no Langfuse call, no state write")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        client = client_from_env()
    except ManusAuthError as exc:
        return _fail(exc.reason, "Manus API key missing")
    config = None
    if not args.dry_run:
        config = langfuse_config()
        if config is None:
            return _fail("langfuse-env", "LANGFUSE_HOST/BASE_URL, PUBLIC_KEY and SECRET_KEY are required")

    state_path = Path(args.state_file).expanduser() if args.state_file else (
        observe_root() / "state" / "manus-langfuse.json"
    )
    state = read_json(state_path, {})
    if not isinstance(state, dict) or state.get("version") != STATE_VERSION:
        state = {"version": STATE_VERSION, "tasks": {}}
    tasks_state: dict[str, dict[str, Any]] = state.setdefault("tasks", {})

    host = host_name()
    lo_ms = int((dt.datetime.now().timestamp() - args.lookback_hours * 3600) * 1000)
    summary = {"tasks": 0, "turns": 0, "sent": 0, "failed": 0, "open": 0}
    exit_code = EXIT_OK
    try:
        tasks, scan_stop, _pages = scan_tasks(
            client, lo_ms=lo_ms, stale_pages=args.stale_pages, max_tasks=args.max_tasks
        )
        summary["scan_stop"] = scan_stop
        for task in tasks:
            if task_activity_ms(task) < lo_ms:
                continue
            summary["tasks"] += 1
            task_id = str(task["id"])
            entry = tasks_state.setdefault(task_id, {"cursor": None, "sent_turns": 0})
            try:
                events = _task_events(client, task_id, start_event_id=entry.get("cursor"), max_pages=args.max_pages)
            except ManusError as exc:
                print(f"skip task {task_id}: {exc.reason}", file=sys.stderr)
                exit_code = max(exit_code, EXIT_TRANSIENT)
                continue
            if not events:
                continue
            closed, still_open = group_turns(events)
            if still_open is not None:
                summary["open"] += 1
            cursor = entry.get("cursor")
            for turn in closed:
                if not _after(turn, events, cursor) or not turn_has_content(turn):
                    continue
                summary["turns"] += 1
                payload = turn_otlp_payload(turn, task, host=host)
                trace_id = turn_trace_id(task_id, turn.start_event_id)
                if args.dry_run:
                    spans = len(payload["resourceSpans"][0]["scopeSpans"][0]["spans"])
                    print(f"dry-run trace={trace_id} task={task_id} start={turn.start_event_id} spans={spans}")
                    _advance(entry, turn)
                    summary["sent"] += 1
                    continue
                assert config is not None
                result = post_otlp(*config, payload)
                if result.status == "sent":
                    _advance(entry, turn)
                    summary["sent"] += 1
                elif result.status == "unauthorized":
                    return _fail("langfuse-unauthorized", result.error or "HTTP 401")
                else:
                    summary["failed"] += 1
                    exit_code = EXIT_TRANSIENT
                    print(f"export failed task={task_id} turn={turn.start_event_id}: {result.error}", file=sys.stderr)
                    break
    except ManusAuthError as exc:
        return _fail(exc.reason, "Manus API key rejected")
    except ManusError as exc:
        exit_code = max(exit_code, EXIT_TRANSIENT)
        summary["reason"] = exc.reason
    finally:
        if not args.dry_run:
            write_json_atomic(state_path, state)
    print(json.dumps(summary, ensure_ascii=False))
    return exit_code


def _task_events(
    client: ManusClient, task_id: str, *, start_event_id: str | None, max_pages: int
) -> list[dict[str, Any]]:
    events: list[dict[str, Any]] = []
    cursor: str | None = None
    start: str | None = start_event_id
    for _ in range(max_pages):
        page = client.list_messages(task_id, cursor=cursor, start_event_id=start, limit=_MESSAGE_PAGE)
        batch = [event for event in page.get("messages") or [] if isinstance(event, dict)]
        events.extend(batch)
        if not page.get("has_more"):
            break
        next_cursor = page.get("next_cursor")
        if not isinstance(next_cursor, str) or not next_cursor:
            break
        cursor, start = next_cursor, None
    return dedupe_sorted(events)


def _after(turn: Turn, events: list[dict[str, Any]], cursor: str | None) -> bool:
    """True when the turn ends after `cursor` (None = nothing exported yet)."""
    if cursor is None or turn.end is None:
        return True
    ids = [event["id"] for event in events]
    if cursor not in ids:
        # The stored cursor is not in the fetched range: export. Same ids on retry.
        return True
    return ids.index(turn.end["id"]) > ids.index(cursor)


def _advance(entry: dict[str, Any], turn: Turn) -> None:
    if turn.end is not None:
        entry["cursor"] = turn.end["id"]
        entry["sent_turns"] = int(entry.get("sent_turns") or 0) + 1


def _fail(reason: str, message: str) -> int:
    print(json.dumps({"error": reason, "message": message}, ensure_ascii=False), file=sys.stderr)
    return EXIT_AUTH if reason in {"no-key", "unauthorized", "langfuse-env", "langfuse-unauthorized"} else EXIT_TRANSIENT


if __name__ == "__main__":
    raise SystemExit(main())
