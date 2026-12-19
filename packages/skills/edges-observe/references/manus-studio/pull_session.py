#!/usr/bin/env python3
"""edges-observe, session backend, Manus Studio source.

Pull every Manus task event in `[from, to)` and write it to the host-local
session observe directory:

    ~/.local/share/edges/observe/session/<pull start>/
      sessions.jsonl           one line per task with records in the window
      records/manus-<id>.jsonl raw `task.listMessages` events, unchanged
      pull.json                backend / source / window / status / count

Manus tasks live on the Manus account, not on this host: the source is
account-scoped and records carry `scope: account` and no device. Gaps
(`no-key`, `unauthorized`, `unreachable`, `api_error`, `empty`) are recorded
in `pull.json` and are not pull failures.

Exit codes: 0 wrote pull.json (ok or gap), 1 transient error, 2 missing or
rejected Manus API key. Usage of the key is never logged.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parent))

from manus_api import (  # noqa: E402
    ManusApiError,
    ManusAuthError,
    ManusClient,
    ManusError,
    client_from_env,
    scan_tasks,
)
from manus_common import (  # noqa: E402
    WindowError,
    dedupe_sorted,
    event_in_window,
    event_ms,
    file_safe_stamp,
    host_name,
    iso_from_ms,
    observe_root,
    parse_instant,
    parse_window,
    task_activity_ms,
    write_json_atomic,
    write_jsonl,
)

EXIT_OK = 0
EXIT_TRANSIENT = 1
EXIT_AUTH = 2
_MESSAGE_PAGE = 200
_SAFE_ID = re.compile(r"[^A-Za-z0-9_-]+")


def parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Pull Manus task events into the session observe directory.")
    parser.add_argument("--from", dest="from_", required=True, help="ISO 8601 with offset, inclusive")
    parser.add_argument("--to", dest="to_", required=True, help="ISO 8601 with offset, exclusive")
    parser.add_argument("--observe-root", default=None, help="default ~/.local/share/edges/observe")
    parser.add_argument("--stale-pages", type=int, default=2)
    parser.add_argument("--max-tasks", type=int, default=2000)
    parser.add_argument("--max-pages", type=int, default=500, help="message pages per task")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        lo_ms, hi_ms = parse_window(args.from_, args.to_)
    except WindowError as exc:
        print(f"window: {exc}", file=sys.stderr)
        return EXIT_AUTH
    started = dt.datetime.now().astimezone()
    run_dir = observe_root(args.observe_root) / "session" / file_safe_stamp(started)
    (run_dir / "records").mkdir(parents=True, exist_ok=True)
    report: dict[str, Any] = {
        "backend": "session",
        "source": "manus",
        "scope": "account",
        "host": host_name(),
        "window": {"from": parse_instant(args.from_).isoformat(), "to": parse_instant(args.to_).isoformat()},
        "pulledAt": started.isoformat(timespec="seconds"),
        "status": "gap",
        "count": 0,
        "tasks_scanned": 0,
        "tasks_in_window": 0,
        "scan_stop": None,
        "run_dir": str(run_dir),
    }

    try:
        client = client_from_env()
    except ManusAuthError as exc:
        return _finish(report, run_dir, exc.reason, EXIT_AUTH)

    sessions: list[dict[str, Any]] = []
    try:
        tasks, scan_stop, _pages = scan_tasks(
            client, lo_ms=lo_ms, stale_pages=args.stale_pages, max_tasks=args.max_tasks
        )
        report["scan_stop"] = scan_stop
        report["tasks_scanned"] = len(tasks)
        for task in tasks:
            if task_activity_ms(task) < lo_ms:
                continue
            report["tasks_in_window"] += 1
            records = _task_records(client, str(task["id"]), lo_ms=lo_ms, hi_ms=hi_ms, max_pages=args.max_pages)
            if not records:
                continue
            task_id = str(task["id"])
            rel = Path("records") / f"manus-{_SAFE_ID.sub('-', task_id)}.jsonl"
            write_jsonl(run_dir / rel, records)
            report["count"] += len(records)
            sessions.append(_session_row(task, rel, records))
        write_jsonl(run_dir / "sessions.jsonl", sessions)
        if report["count"]:
            report["status"] = "ok"
            return _finish(report, run_dir, None, EXIT_OK)
        return _finish(report, run_dir, "empty", EXIT_OK)
    except ManusAuthError as exc:
        return _finish(report, run_dir, exc.reason, EXIT_AUTH)
    except ManusError as exc:
        return _finish(report, run_dir, exc.reason, EXIT_TRANSIENT)
    except OSError as exc:
        print(f"local write failed: {type(exc).__name__}", file=sys.stderr)
        report["reason"] = "local-io"
        write_json_atomic(run_dir / "pull.json", report)
        return EXIT_TRANSIENT


def _task_records(client: ManusClient, task_id: str, *, lo_ms: int, hi_ms: int, max_pages: int) -> list[dict[str, Any]]:
    events: list[dict[str, Any]] = []
    cursor: str | None = None
    start_event_id: str | None = None
    for _ in range(max_pages):
        page = client.list_messages(task_id, cursor=cursor, start_event_id=start_event_id, limit=_MESSAGE_PAGE)
        batch = [event for event in page.get("messages") or [] if isinstance(event, dict)]
        events.extend(batch)
        if batch and all(_ms(event) >= hi_ms for event in batch):
            break
        if not page.get("has_more"):
            break
        next_cursor = page.get("next_cursor")
        if not isinstance(next_cursor, str) or not next_cursor:
            break
        cursor, start_event_id = next_cursor, None
    return [event for event in dedupe_sorted(events) if event_in_window(event, lo_ms, hi_ms)]


def _ms(event: dict[str, Any]) -> int:
    try:
        return event_ms(event)
    except ValueError:
        return -1


def _session_row(task: dict[str, Any], rel: Path, records: list[dict[str, Any]]) -> dict[str, Any]:
    owner = task.get("owner")
    first, last = event_ms(records[0]), event_ms(records[-1])
    return {
        "agent": "manus-studio",
        "session_id": str(task["id"]),
        "source": "manus-api",
        "source_file": str(rel),
        "records": len(records),
        "first": iso_from_ms(first),
        "last": iso_from_ms(last),
        "scope": "account",
        "title": task.get("title"),
        "status": task.get("status"),
        "task_type": task.get("task_type"),
        "project_id": task.get("project_id"),
        "agent_profile": task.get("agent_profile"),
        "owner_id": owner.get("id") if isinstance(owner, dict) else None,
    }


def _finish(report: dict[str, Any], run_dir: Path, reason: str | None, code: int) -> int:
    if reason:
        report["reason"] = reason
        report["status"] = "gap"
    write_json_atomic(run_dir / "pull.json", report)
    print(json.dumps({k: report[k] for k in ("status", "count", "reason", "run_dir") if k in report}, ensure_ascii=False))
    return code


if __name__ == "__main__":
    raise SystemExit(main())
