"""Shared helpers for the Manus Studio observe source.

Standard library only. Nothing here reads or writes credentials.
The time window is `[from, to)` on event `timestamp` (Unix milliseconds).
"""

from __future__ import annotations

import datetime as dt
import json
import os
import socket
import tempfile
from collections.abc import Iterable, Mapping
from pathlib import Path
from typing import Any

DEFAULT_OBSERVE_ROOT = "~/.local/share/edges/observe"
MAX_ATTR = 8000


class WindowError(ValueError):
    """`from` / `to` is missing an offset, unparsable, or not left-closed."""


def parse_instant(text: str) -> dt.datetime:
    """ISO 8601 with an explicit offset, e.g. `2026-12-19T00:00:00+08:00`."""
    raw = (text or "").strip()
    if not raw:
        raise WindowError("empty instant")
    if raw.endswith(("Z", "z")):
        raw = raw[:-1] + "+00:00"
    try:
        value = dt.datetime.fromisoformat(raw)
    except ValueError as exc:
        raise WindowError(f"not ISO 8601: {text!r}") from exc
    if value.tzinfo is None or value.utcoffset() is None:
        raise WindowError(f"missing UTC offset: {text!r}")
    return value


def parse_window(from_text: str, to_text: str) -> tuple[int, int]:
    """Return `(from_ms, to_ms)`, left closed, right open."""
    lo = parse_instant(from_text)
    hi = parse_instant(to_text)
    if lo >= hi:
        raise WindowError("from must be earlier than to")
    return int(lo.timestamp() * 1000), int(hi.timestamp() * 1000)


def file_safe_stamp(moment: dt.datetime) -> str:
    """`YYYY-MM-DDTHH-mm-ss+HH-mm` in the given instant's own offset."""
    offset = moment.utcoffset() or dt.timedelta(0)
    sign = "+" if offset >= dt.timedelta(0) else "-"
    minutes = int(abs(offset.total_seconds()) // 60)
    return f"{moment.strftime('%Y-%m-%dT%H-%M-%S')}{sign}{minutes // 60:02d}-{minutes % 60:02d}"


def iso_from_ms(value_ms: int) -> str:
    """Local-offset ISO 8601 with seconds precision."""
    return dt.datetime.fromtimestamp(value_ms / 1000).astimezone().isoformat(timespec="seconds")


def observe_root(override: str | None = None) -> Path:
    return Path(os.path.expanduser(override or DEFAULT_OBSERVE_ROOT))


def host_name() -> str:
    return socket.gethostname()


def as_int(value: Any) -> int | None:
    """Integer, or a decimal string of one. Booleans and blanks are not numbers.

    Some Manus projections return `created_at` / `last_activity_at` and event
    `timestamp` as strings; the documented shape is integer.
    """
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(value) if value.is_integer() else None
    if isinstance(value, str):
        text = value.strip()
        if text.lstrip("-").isdigit():
            return int(text)
    return None


def seconds_to_ms(value: int) -> int:
    """Unix seconds or milliseconds by magnitude; returns ms."""
    return value if abs(value) >= 10**12 else value * 1000


def event_ms(event: Mapping[str, Any]) -> int:
    value = as_int(event.get("timestamp"))
    if value is None:
        raise ValueError("event without integer timestamp")
    return seconds_to_ms(value)


def event_in_window(event: Mapping[str, Any], lo_ms: int, hi_ms: int) -> bool:
    try:
        value = event_ms(event)
    except ValueError:
        return False
    return lo_ms <= value < hi_ms


def dedupe_sorted(events: Iterable[Mapping[str, Any]]) -> list[dict[str, Any]]:
    """Unique by `id`, ordered by `(timestamp, id)`. Timestamp-less events are dropped."""
    seen: set[str] = set()
    unique: list[dict[str, Any]] = []
    for event in events:
        if not isinstance(event, dict):
            continue
        event_id = event.get("id")
        if not isinstance(event_id, str) or event_id in seen:
            continue
        try:
            event_ms(event)
        except ValueError:
            continue
        seen.add(event_id)
        unique.append(event)
    unique.sort(key=lambda item: (event_ms(item), item["id"]))
    return unique


def task_activity_ms(task: Mapping[str, Any]) -> int:
    """Latest known activity in ms. `last_activity_at` first, then `updated_at`, `created_at` (seconds)."""
    for key in ("last_activity_at", "updated_at", "created_at"):
        value = as_int(task.get(key))
        if value is not None:
            return seconds_to_ms(value)
    return 0


def scan_should_stop(
    page_tasks: Iterable[Mapping[str, Any]],
    *,
    lo_ms: int,
    stale_pages: int,
    stale_so_far: int,
) -> tuple[bool, int]:
    """Task lists sort by creation time, so an old task can still be active.

    Stop only after `stale_pages` consecutive pages whose tasks were all last
    active before the window. Returns `(stop, stale_so_far)`. A page without
    activity fields never counts as stale.
    """
    page = list(page_tasks)
    if not page:
        return True, stale_so_far
    if all(task_activity_ms(task) < lo_ms for task in page):
        stale_so_far += 1
    else:
        stale_so_far = 0
    return stale_so_far >= max(1, stale_pages), stale_so_far


def write_json_atomic(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=path.name + ".", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(data, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def read_json(path: Path, default: Any) -> Any:
    try:
        with path.open(encoding="utf-8") as handle:
            return json.load(handle)
    except FileNotFoundError:
        return default
    except json.JSONDecodeError:
        return default


def clip(text: str, limit: int = MAX_ATTR) -> str:
    if len(text) <= limit:
        return text
    return text[:limit] + "…[truncated]"


def write_jsonl(path: Path, rows: Iterable[Any]) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    count = 0
    with path.open("w", encoding="utf-8") as handle:
        for row in rows:
            handle.write(json.dumps(row, ensure_ascii=False) + "\n")
            count += 1
    return count
