"""Turn the Manus `task.listMessages` events of one task into OTLP traces.

A turn starts at a `user_message` and closes at a `status_update` with
`agent_status` in `stopped` / `error` / `waiting`, or at `user_stop`. Events
before the first user message belong to an agent-started turn. A turn that is
still open is not exported.

Trace id: `sha256("manus:turn:<task id>:<turn start event id>")[:32]`.
Span ids: `sha256("manus:span:<trace id>:<event id>")[:16]`.
Re-exporting the same turn yields the same ids, so a retry does not multiply
traces with different ids.

Nothing here touches the network or reads credentials.
"""

from __future__ import annotations

import hashlib
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from typing import Any

from manus_common import MAX_ATTR, clip, dedupe_sorted, event_ms

CLOSING_STATUSES = frozenset({"stopped", "error", "waiting"})
_MAX_CHILD_SPANS = 60
_NAME_LIMIT = 120
_TRACE_NAME = "Manus Turn"


@dataclass
class Turn:
    start: dict[str, Any]
    events: list[dict[str, Any]] = field(default_factory=list)
    end: dict[str, Any] | None = None
    reason: str | None = None

    @property
    def start_event_id(self) -> str:
        return str(self.start["id"])

    @property
    def last_ms(self) -> int:
        if self.events:
            return max(event_ms(self.events[-1]), event_ms(self.start))
        return event_ms(self.start)

    def user_text(self) -> str | None:
        if self.start.get("type") == "user_message":
            return _text((self.start.get("user_message") or {}).get("content"))
        return None

    def assistant_texts(self) -> list[str]:
        texts: list[str] = []
        for event in self.events:
            if event.get("type") == "assistant_message":
                text = _text((event.get("assistant_message") or {}).get("content"))
                if text:
                    texts.append(text)
        return texts


def group_turns(events: Iterable[Mapping[str, Any]]) -> tuple[list[Turn], Turn | None]:
    """Return `(closed turns, open turn)`. Input order does not matter."""
    turns: list[Turn] = []
    current: Turn | None = None
    for event in dedupe_sorted(events):
        kind = event.get("type")
        if kind == "user_message":
            if current is not None:
                turns.append(current)
            current = Turn(start=event, events=[event])
            continue
        if current is None:
            current = Turn(start=event)
        current.events.append(event)
        if kind == "status_update":
            status = (event.get("status_update") or {}).get("agent_status")
            if status in CLOSING_STATUSES:
                current.end, current.reason = event, str(status)
        elif kind == "user_stop":
            current.end, current.reason = event, "user_stop"
    if current is not None:
        turns.append(current)
    closed = [turn for turn in turns if turn.end is not None]
    still_open = current if current is not None and current.end is None else None
    return closed, still_open


def turn_has_content(turn: Turn) -> bool:
    """A turn worth a trace: a user message, or agent output / an error."""
    if turn.user_text():
        return True
    if turn.assistant_texts():
        return True
    return any(event.get("type") in ("error_message", "tool_used") for event in turn.events)


def turn_trace_id(task_id: str, start_event_id: str) -> str:
    return hashlib.sha256(f"manus:turn:{task_id}:{start_event_id}".encode()).hexdigest()[:32]


def span_id(trace_id: str, event_id: str) -> str:
    return hashlib.sha256(f"manus:span:{trace_id}:{event_id}".encode()).hexdigest()[:16]


def turn_otlp_payload(
    turn: Turn,
    task: Mapping[str, Any],
    *,
    host: str,
    environment: str = "manus",
) -> dict[str, Any]:
    """One trace per closed turn: root = turn, children = tools / reasoning / messages."""
    task_id = str(task.get("id") or "")
    if not task_id:
        raise ValueError("task without id")
    trace_id = turn_trace_id(task_id, turn.start_event_id)
    root_id = span_id(trace_id, f"root:{turn.start_event_id}")
    title = _text(task.get("title")) or task_id
    tags = ["source:manus-studio", f"device:{host}", f"task:{task_id}", "scope:account"]
    metadata = {
        "manus.task_id": task_id,
        "manus.scope": "account",
        "manus.device": host,
        "manus.turn.start_event": turn.start_event_id,
        "manus.turn.end_reason": turn.reason or "",
    }
    for key, attr in (
        ("project_id", "manus.project_id"),
        ("task_type", "manus.task_type"),
        ("agent_profile", "manus.agent_profile"),
        ("owner", "manus.owner_id"),
        ("credit_usage", "manus.task_credit_usage"),
    ):
        value = task.get(key)
        if isinstance(value, dict) and key == "owner":
            value = value.get("id")
        if value not in (None, "", 0):
            metadata[attr] = str(value)

    assistant = turn.assistant_texts()
    errored = turn.reason == "error" or any(e.get("type") == "error_message" for e in turn.events)
    start_ns = event_ms(turn.start) * 1_000_000
    end_ns = max(turn.last_ms, event_ms(turn.start) + 1) * 1_000_000
    root: dict[str, Any] = {
        "traceId": trace_id,
        "spanId": root_id,
        "name": _TRACE_NAME,
        "kind": 1,
        "startTimeUnixNano": str(start_ns),
        "endTimeUnixNano": str(end_ns),
        "attributes": _merge(
            [
                _str("langfuse.session.id", task_id),
                _str("session.id", task_id),
                _str("langfuse.trace.name", clip(title, _NAME_LIMIT)),
                _str("langfuse.environment", environment),
                _str_array("langfuse.trace.tags", tags),
                _str("langfuse.observation.type", "agent"),
                _str("langfuse.observation.input", turn.user_text()),
                _str("langfuse.observation.output", assistant[-1] if assistant else None),
                *[_str(f"langfuse.trace.metadata.{key}", value) for key, value in metadata.items()],
            ]
        ),
    }
    if errored:
        root["status"] = {"code": 2}

    spans = [root]
    for event in turn.events[:_MAX_CHILD_SPANS]:
        if event is turn.start or event.get("type") == "user_message":
            continue
        child = _event_span(event, trace_id, root_id)
        if child is not None:
            spans.append(child)
    return {"resourceSpans": [{"resource": {"attributes": [_str("service.name", "manus-studio")]}, "scopeSpans": [{"scope": {"name": "edges-observe"}, "spans": spans}]}]}


def _event_span(event: Mapping[str, Any], trace_id: str, root_id: str) -> dict[str, Any] | None:
    kind = event.get("type")
    event_id = str(event.get("id"))
    start_ns = event_ms(event) * 1_000_000
    attrs: list[dict[str, Any] | None] = [_str("manus.event_id", event_id)]
    name = kind or "event"
    observation_type = "span"
    output: str | None = None
    status: int | None = None
    if kind == "tool_used":
        tool = event.get("tool_used") or {}
        message = tool.get("message") or {}
        action = _text(message.get("action"))
        param = _text(message.get("param"))
        label = " ".join(part for part in (tool.get("tool"), tool.get("brief")) if part)
        name = clip(label or "tool", _NAME_LIMIT)
        observation_type = "tool"
        attrs += [
            _str("manus.tool", tool.get("tool")),
            _str("manus.tool_status", tool.get("status")),
            _str("manus.action_id", tool.get("action_id")),
        ]
        if tool.get("status") == "error":
            status = 2
        output = _text(tool.get("description")) or _text(tool.get("brief"))
        span_input = " ".join(part for part in (action, param) if part) or None
    elif kind == "explanation":
        name = "explanation"
        output = _text((event.get("explanation") or {}).get("content"))
        span_input = None
    elif kind == "assistant_message":
        payload = event.get("assistant_message") or {}
        name = "assistant_message"
        output = _text(payload.get("content"))
        attrs.append(_str("manus.delivery_kind", payload.get("delivery_kind")))
        span_input = None
    elif kind == "error_message":
        payload = event.get("error_message") or {}
        name = "error"
        output = _text(payload.get("content"))
        attrs.append(_str("manus.error_type", payload.get("error_type")))
        status = 2
        span_input = None
    elif kind == "status_update":
        payload = event.get("status_update") or {}
        name = f"status:{payload.get('agent_status') or 'unknown'}"
        output = _text(payload.get("brief")) or _text(payload.get("description"))
        span_input = None
    else:
        return None
    attrs += [_str("langfuse.observation.type", observation_type), _str("langfuse.observation.input", span_input), _str("langfuse.observation.output", clip(output) if output else None)]
    span: dict[str, Any] = {
        "traceId": trace_id,
        "spanId": span_id(trace_id, event_id),
        "parentSpanId": root_id,
        "name": name,
        "kind": 1,
        "startTimeUnixNano": str(start_ns),
        "endTimeUnixNano": str(start_ns + 1_000_000),
        "attributes": _merge(attrs),
    }
    if status is not None:
        span["status"] = {"code": status}
    return span


def _text(value: Any) -> str | None:
    if isinstance(value, str) and value.strip():
        return value.strip()
    return None


def _merge(items: Iterable[dict[str, Any] | None]) -> list[dict[str, Any]]:
    return [item for item in items if item is not None]


def _str(key: str, value: Any) -> dict[str, Any] | None:
    if value is None or value == "":
        return None
    return {"key": key, "value": {"stringValue": clip(str(value), MAX_ATTR)}}


def _str_array(key: str, values: list[str]) -> dict[str, Any]:
    return {"key": key, "value": {"arrayValue": {"values": [{"stringValue": v} for v in values]}}}


__all__ = [
    "CLOSING_STATUSES",
    "Turn",
    "group_turns",
    "span_id",
    "turn_has_content",
    "turn_otlp_payload",
    "turn_trace_id",
]
