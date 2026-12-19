"""Unit tests for the Manus Studio observe scripts. No network, no real keys."""

from __future__ import annotations

import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

_SCRIPTS = Path(__file__).resolve().parents[1]
if str(_SCRIPTS) not in sys.path:
    sys.path.insert(0, str(_SCRIPTS))

import export_langfuse  # noqa: E402
import manus_api  # noqa: E402
import pull_session  # noqa: E402
from manus_common import (  # noqa: E402
    WindowError,
    as_int,
    dedupe_sorted,
    event_in_window,
    event_ms,
    file_safe_stamp,
    parse_window,
    scan_should_stop,
    task_activity_ms,
)
from otlp import PostResult, post_otlp  # noqa: E402
from turns import group_turns, turn_has_content, turn_otlp_payload, turn_trace_id  # noqa: E402

import datetime as dt  # noqa: E402
import urllib.error  # noqa: E402

TASK = {
    "id": "taskA",
    "title": "example task",
    "status": "stopped",
    "task_type": "project",
    "project_id": "proj1",
    "owner": {"id": "owner1", "name": "someone"},
    "agent_profile": "manus-1.6",
    "credit_usage": 7,
    "created_at": 1_700_000_000,
    "updated_at": 1_700_000_100,
    "last_activity_at": 1_700_000_100_000,
}
T0 = 1_700_000_050_000


def ev(event_id: str, offset: int, kind: str = "status_update", **payload: object) -> dict:
    body = payload or {"agent_status": "running", "brief": "working"}
    return {"id": event_id, "type": kind, kind: body, "timestamp": T0 + offset}


def user(event_id: str, offset: int, text: str) -> dict:
    return ev(event_id, offset, "user_message", content=text, message_type="text")


def assistant(event_id: str, offset: int, text: str) -> dict:
    return ev(event_id, offset, "assistant_message", content=text)


def stopped(event_id: str, offset: int) -> dict:
    return ev(event_id, offset, "status_update", agent_status="stopped", brief="done")


def tool(event_id: str, offset: int, status: str = "success") -> dict:
    return ev(
        event_id,
        offset,
        "tool_used",
        tool="browser",
        action_id="a1",
        status=status,
        brief="Open page",
        description="Opened https://example.invalid",
        message={"action": "navigate", "param": "https://example.invalid"},
    )


def turn_events(tag: str, base: int, *, close: bool = True) -> list[dict]:
    events = [user(f"u-{tag}", base, f"please do {tag}"), tool(f"t-{tag}", base + 10)]
    events.append(assistant(f"a-{tag}", base + 20, f"did {tag}"))
    if close:
        events.append(stopped(f"s-{tag}", base + 30))
    return events


class WindowTests(unittest.TestCase):
    def test_offsets_required_and_left_closed(self) -> None:
        lo, hi = parse_window("2026-12-18T00:00:00+08:00", "2026-12-19T00:00:00+08:00")
        self.assertEqual(hi - lo, 86_400_000)
        with self.assertRaises(WindowError):
            parse_window("2026-12-18T00:00:00", "2026-12-19T00:00:00")
        with self.assertRaises(WindowError):
            parse_window("2026-12-19T00:00:00+08:00", "2026-12-18T00:00:00+08:00")

    def test_z_suffix_and_file_safe_stamp(self) -> None:
        lo, _ = parse_window("2026-12-18T16:00:00Z", "2026-12-19T16:00:00Z")
        self.assertEqual(lo, int(dt.datetime(2026, 12, 18, 16, tzinfo=dt.timezone.utc).timestamp() * 1000))
        moment = dt.datetime(2026, 12, 1, 5, 0, 0, tzinfo=dt.timezone(dt.timedelta(hours=8)))
        self.assertEqual(file_safe_stamp(moment), "2026-12-01T05-00-00+08-00")
        west = dt.datetime(2026, 12, 1, 5, 0, 0, tzinfo=dt.timezone(-dt.timedelta(hours=5, minutes=30)))
        self.assertEqual(file_safe_stamp(west), "2026-12-01T05-00-00-05-30")

    def test_event_window_is_right_open(self) -> None:
        self.assertTrue(event_in_window({"timestamp": 1_700_000_050_000}, 1_700_000_050_000, 1_700_000_050_010))
        self.assertFalse(event_in_window({"timestamp": 1_700_000_050_010}, 1_700_000_050_000, 1_700_000_050_010))
        self.assertFalse(event_in_window({"timestamp": "not a number"}, 1_700_000_050_000, 1_700_000_050_010))

    def test_dedupe_sorted(self) -> None:
        rows = dedupe_sorted([stopped("b", 20), user("a", 10, "x"), user("a", 10, "x"), {"id": "x", "type": "e"}])
        self.assertEqual([row["id"] for row in rows], ["a", "b"])

    def test_string_timestamps_from_real_api(self) -> None:
        # 2026-12-19 live check: task fields are seconds as strings, events are ms as strings.
        self.assertEqual(as_int("1797680703"), 1797680703)
        self.assertIsNone(as_int(True))
        self.assertIsNone(as_int(""))
        self.assertEqual(event_ms({"timestamp": "1700000050123"}), 1_700_000_050_123)
        self.assertEqual(event_ms({"timestamp": 1_700_000_050}), 1_700_000_050_000)
        self.assertTrue(event_in_window({"timestamp": "1700000050000"}, 1_700_000_050_000, 1_700_000_050_001))
        self.assertEqual(task_activity_ms({"last_activity_at": "1797680703"}), 1_797_680_703_000)
        self.assertEqual(task_activity_ms({"updated_at": "1797407242"}), 1_797_407_242_000)
        rows = dedupe_sorted([{"id": "b", "type": "status_update", "timestamp": "1700000050020"}, user("a", 10, "x")])
        self.assertEqual([row["id"] for row in rows], ["a", "b"])

    def test_scan_stop_needs_consecutive_stale_pages(self) -> None:
        old = {"id": "old", "last_activity_at": "1700000000"}
        new = {"id": "new", "last_activity_at": 10**14}
        lo = 1_800_000_000_000
        stop, stale = scan_should_stop([old], lo_ms=lo, stale_pages=2, stale_so_far=0)
        self.assertFalse(stop)
        stop, stale = scan_should_stop([old], lo_ms=lo, stale_pages=2, stale_so_far=stale)
        self.assertTrue(stop)
        stop, stale = scan_should_stop([new], lo_ms=lo, stale_pages=2, stale_so_far=stale)
        self.assertFalse(stop)
        self.assertEqual(stale, 0)
        self.assertTrue(scan_should_stop([], lo_ms=lo, stale_pages=2, stale_so_far=0)[0])


class TurnTests(unittest.TestCase):
    def test_closed_and_open(self) -> None:
        closed, open_turn = group_turns(turn_events("1", 0) + turn_events("2", 1000, close=False))
        self.assertEqual(len(closed), 1)
        self.assertIsNotNone(open_turn)
        self.assertEqual(open_turn.start["id"], "u-2")
        self.assertEqual(closed[0].reason, "stopped")

    def test_waiting_closes_and_error_marks_error(self) -> None:
        events = [user("u", 0, "hi"), ev("w", 5, "status_update", agent_status="waiting", brief="need input")]
        closed, open_turn = group_turns(events)
        self.assertIsNone(open_turn)
        self.assertEqual(closed[0].reason, "waiting")
        events = [user("u", 0, "hi"), ev("e", 5, "error_message", content="boom", error_type="x"), stopped("s", 9)]
        payload = turn_otlp_payload(group_turns(events)[0][0], TASK, host="h")
        root = payload["resourceSpans"][0]["scopeSpans"][0]["spans"][0]
        self.assertEqual(root["status"], {"code": 2})

    def test_user_stop_and_agent_started_turn(self) -> None:
        closed, _ = group_turns([user("u", 0, "hi"), ev("x", 5, "user_stop")])
        self.assertEqual(closed[0].reason, "user_stop")
        closed, open_turn = group_turns([assistant("a", 0, "unprompted"), stopped("s", 5)])
        self.assertEqual(len(closed), 1)
        self.assertIsNone(closed[0].user_text())
        self.assertTrue(turn_has_content(closed[0]))
        self.assertIsNone(open_turn)

    def test_trace_id_deterministic_and_payload_shape(self) -> None:
        closed, _ = group_turns(turn_events("1", 0))
        turn = closed[0]
        first = turn_trace_id("taskA", turn.start_event_id)
        self.assertEqual(first, turn_trace_id("taskA", "u-1"))
        self.assertEqual(len(first), 32)
        payload = turn_otlp_payload(turn, TASK, host="mac1")
        spans = payload["resourceSpans"][0]["scopeSpans"][0]["spans"]
        root, *children = spans
        self.assertEqual(root["traceId"], first)
        self.assertEqual(root["name"], "Manus Turn")
        attrs = {item["key"]: item["value"] for item in root["attributes"]}
        self.assertEqual(attrs["langfuse.session.id"], {"stringValue": "taskA"})
        self.assertEqual(attrs["langfuse.observation.input"], {"stringValue": "please do 1"})
        self.assertEqual(attrs["langfuse.observation.output"], {"stringValue": "did 1"})
        self.assertEqual(attrs["langfuse.environment"], {"stringValue": "manus"})
        tags = [v["stringValue"] for v in attrs["langfuse.trace.tags"]["arrayValue"]["values"]]
        self.assertEqual(tags, ["source:manus-studio", "device:mac1", "task:taskA", "scope:account"])
        self.assertEqual(attrs["langfuse.trace.metadata.manus.scope"], {"stringValue": "account"})
        self.assertEqual(attrs["langfuse.trace.metadata.manus.owner_id"], {"stringValue": "owner1"})
        tool_spans = [span for span in children if span["name"].startswith("browser")]
        self.assertEqual(len(tool_spans), 1)
        tool_attrs = {item["key"]: item["value"] for item in tool_spans[0]["attributes"]}
        self.assertEqual(tool_attrs["langfuse.observation.type"], {"stringValue": "tool"})
        self.assertEqual(tool_spans[0]["parentSpanId"], root["spanId"])
        again = turn_otlp_payload(turn, TASK, host="mac1")
        self.assertEqual(json.dumps(payload, sort_keys=True), json.dumps(again, sort_keys=True))


class FakeResponse:
    def __init__(self, status: int, body: dict | str, headers: dict | None = None) -> None:
        self.status = status
        self._body = json.dumps(body).encode() if isinstance(body, dict) else body.encode()
        self.headers = headers or {}

    def read(self) -> bytes:
        return self._body

    def getcode(self) -> int:
        return self.status

    def __enter__(self) -> "FakeResponse":
        return self

    def __exit__(self, *exc: object) -> None:
        return None


class ScriptedOpener:
    def __init__(self, *results: FakeResponse | Exception) -> None:
        self.results = list(results)
        self.requests: list[object] = []

    def __call__(self, request, timeout=None):  # noqa: ANN001
        self.requests.append(request)
        result = self.results.pop(0)
        if isinstance(result, Exception):
            raise result
        return result


class ApiTests(unittest.TestCase):
    def test_missing_key(self) -> None:
        with self.assertRaises(manus_api.ManusAuthError) as ctx:
            manus_api.client_from_env({})
        self.assertEqual(ctx.exception.reason, "no-key")

    def test_401_is_auth_and_key_not_in_message(self) -> None:
        opener = ScriptedOpener(FakeResponse(401, {"ok": False, "error": {"code": "unauthorized"}}))
        client = manus_api.ManusClient("secret-key-value", opener=opener)
        with self.assertRaises(manus_api.ManusAuthError) as ctx:
            client.list_tasks()
        self.assertNotIn("secret-key-value", str(ctx.exception))

    def test_ok_false_unauthorized_code(self) -> None:
        opener = ScriptedOpener(FakeResponse(200, {"ok": False, "error": {"code": "permission_denied"}}))
        with self.assertRaises(manus_api.ManusAuthError):
            manus_api.ManusClient("k", opener=opener).list_tasks()

    def test_429_waits_once_then_fails(self) -> None:
        opener = ScriptedOpener(FakeResponse(429, "slow", {"Retry-After": "1"}), FakeResponse(429, "slow"))
        slept: list[float] = []
        client = manus_api.ManusClient("k", opener=opener, sleep=slept.append)
        with self.assertRaises(manus_api.ManusApiError) as ctx:
            client.list_tasks()
        self.assertEqual(ctx.exception.reason, "rate_limited")
        self.assertEqual(slept, [1.0])

    def test_unreachable(self) -> None:
        opener = ScriptedOpener(urllib.error.URLError("dns"))
        with self.assertRaises(manus_api.ManusUnreachableError) as ctx:
            manus_api.ManusClient("k", opener=opener).list_tasks()
        self.assertEqual(ctx.exception.reason, "unreachable")

    def test_list_messages_params(self) -> None:
        opener = ScriptedOpener(FakeResponse(200, {"ok": True, "messages": []}))
        client = manus_api.ManusClient("k", opener=opener)
        client.list_messages("taskA", start_event_id="e1", cursor="c1")
        url = opener.requests[0].full_url
        self.assertIn("start_event_id=e1", url)
        self.assertNotIn("cursor=", url)
        self.assertIn("verbose=true", url)
        self.assertIn("order=asc", url)


class FakeManus:
    """`start_event_id` is inclusive, `cursor` is a page index; pages of `page_size`."""

    def __init__(self, tasks: list[dict], events: dict[str, list[dict]], page_size: int = 100) -> None:
        self.tasks = tasks
        self.events = events
        self.page_size = page_size
        self.calls = 0

    def list_tasks(self, *, cursor=None, limit=100):  # noqa: ANN001
        start = int(cursor or 0)
        page = self.tasks[start : start + self.page_size]
        has_more = start + self.page_size < len(self.tasks)
        return {"ok": True, "data": page, "has_more": has_more, "next_cursor": str(start + self.page_size) if has_more else None}

    def list_messages(self, task_id, *, cursor=None, start_event_id=None, limit=200, verbose=True):  # noqa: ANN001
        self.calls += 1
        events = self.events.get(task_id, [])
        start = int(cursor or 0)
        if start_event_id:
            ids = [event["id"] for event in events]
            if start_event_id in ids:
                start = ids.index(start_event_id)
        page = events[start : start + self.page_size]
        has_more = start + self.page_size < len(events)
        return {"ok": True, "messages": page, "has_more": has_more, "next_cursor": str(start + self.page_size) if has_more else None}


class PullSessionTests(unittest.TestCase):
    def _run(self, fake, tmp: str, from_: str, to_: str) -> int:
        with mock.patch.object(pull_session, "client_from_env", return_value=fake), mock.patch("sys.stdout", new_callable=io.StringIO):
            return pull_session.main(["--from", from_, "--to", to_, "--observe-root", tmp])

    def test_window_records_and_pull_json(self) -> None:
        outside = [user("old", -86_400_000 * 3, "before"), stopped("olds", -86_400_000 * 3 + 10)]
        inside = turn_events("1", 0)
        with tempfile.TemporaryDirectory() as tmp:
            fake = FakeManus([TASK], {"taskA": outside + inside})
            from_ = dt.datetime.fromtimestamp((T0 - 1000) / 1000).astimezone().isoformat()
            to_ = dt.datetime.fromtimestamp((T0 + 3_600_000) / 1000).astimezone().isoformat()
            self.assertEqual(self._run(fake, tmp, from_, to_), 0)
            run_dir = next((Path(tmp) / "session").iterdir())
            report = json.loads((run_dir / "pull.json").read_text())
            self.assertEqual(report["status"], "ok")
            self.assertEqual(report["backend"], "session")
            self.assertEqual(report["source"], "manus")
            self.assertEqual(report["scope"], "account")
            self.assertEqual(report["count"], 4)
            rows = [json.loads(line) for line in (run_dir / "sessions.jsonl").read_text().splitlines()]
            self.assertEqual(rows[0]["agent"], "manus-studio")
            self.assertEqual(rows[0]["session_id"], "taskA")
            self.assertEqual(rows[0]["records"], 4)
            raw = [json.loads(line) for line in (run_dir / rows[0]["source_file"]).read_text().splitlines()]
            self.assertEqual([event["id"] for event in raw], ["u-1", "t-1", "a-1", "s-1"])
            self.assertRegex(run_dir.name, r"^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}[+-]\d{2}-\d{2}$")

    def test_empty_window_is_gap(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            fake = FakeManus([TASK], {"taskA": turn_events("1", 0)})
            from_ = dt.datetime.fromtimestamp((T0 + 10_000_000) / 1000).astimezone().isoformat()
            to_ = dt.datetime.fromtimestamp((T0 + 20_000_000) / 1000).astimezone().isoformat()
            self.assertEqual(self._run(fake, tmp, from_, to_), 0)
            report = json.loads(next((Path(tmp) / "session").glob("*/pull.json")).read_text())
            self.assertEqual((report["status"], report["reason"]), ("gap", "empty"))

    def test_missing_key_is_gap_and_exit_2(self) -> None:
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(
            pull_session, "client_from_env", side_effect=manus_api.ManusAuthError("x", reason="no-key")
        ), mock.patch("sys.stdout", new_callable=io.StringIO):
            code = pull_session.main(["--from", "2026-12-18T00:00:00+08:00", "--to", "2026-12-19T00:00:00+08:00", "--observe-root", tmp])
            self.assertEqual(code, 2)
            report = json.loads(next((Path(tmp) / "session").glob("*/pull.json")).read_text())
            self.assertEqual((report["status"], report["reason"]), ("gap", "no-key"))


class ExportTests(unittest.TestCase):
    def _main(self, fake, state: str, extra: list[str] | None = None) -> tuple[int, list[dict]]:
        posted: list[dict] = []

        def fake_post(host, public, secret, payload):  # noqa: ANN001
            posted.append(payload)
            return PostResult("sent")

        args = ["--state-file", state, "--lookback-hours", "100000"] + (extra or [])
        with mock.patch.object(export_langfuse, "client_from_env", return_value=fake), mock.patch.object(
            export_langfuse, "langfuse_config", return_value=("http://langfuse.invalid", "p", "s")
        ), mock.patch.object(export_langfuse, "post_otlp", side_effect=fake_post), mock.patch("sys.stdout", new_callable=io.StringIO):
            return export_langfuse.main(args), posted

    def test_open_turn_waits_and_is_sent_once_after_close(self) -> None:
        events = turn_events("1", 0, close=False)
        with tempfile.TemporaryDirectory() as tmp:
            state = str(Path(tmp) / "state.json")
            fake = FakeManus([TASK], {"taskA": events})
            code, posted = self._main(fake, state)
            self.assertEqual((code, posted), (0, []))
            fake.events["taskA"] = events + [stopped("s-1", 30)]
            code, posted = self._main(fake, state)
            self.assertEqual(code, 0)
            self.assertEqual(len(posted), 1)
            code, posted = self._main(fake, state)
            self.assertEqual((code, posted), (0, []))

    def test_next_turn_only_after_previous_cursor(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            state = str(Path(tmp) / "state.json")
            fake = FakeManus([TASK], {"taskA": turn_events("1", 0)})
            self._main(fake, state)
            fake.events["taskA"] = turn_events("1", 0) + turn_events("2", 1000)
            _, posted = self._main(fake, state)
            self.assertEqual(len(posted), 1)
            self.assertEqual(posted[0]["resourceSpans"][0]["scopeSpans"][0]["spans"][0]["traceId"], turn_trace_id("taskA", "u-2"))

    def test_dry_run_writes_no_state(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            state = Path(tmp) / "state.json"
            fake = FakeManus([TASK], {"taskA": turn_events("1", 0)})
            with mock.patch.object(export_langfuse, "client_from_env", return_value=fake), mock.patch("sys.stdout", new_callable=io.StringIO):
                code = export_langfuse.main(["--state-file", str(state), "--lookback-hours", "100000", "--dry-run"])
            self.assertEqual(code, 0)
            self.assertFalse(state.exists())

    def test_missing_langfuse_env_exits_2(self) -> None:
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(
            export_langfuse, "client_from_env", return_value=FakeManus([], {})
        ), mock.patch.object(export_langfuse, "langfuse_config", return_value=None), mock.patch("sys.stderr", new_callable=io.StringIO):
            code = export_langfuse.main(["--state-file", str(Path(tmp) / "s.json")])
            self.assertEqual(code, 2)


class OtlpTests(unittest.TestCase):
    def test_status_mapping(self) -> None:
        self.assertEqual(post_otlp("http://h", "p", "s", {}, opener=ScriptedOpener(FakeResponse(200, {}))).status, "sent")
        result = post_otlp("http://h", "p", "s", {}, opener=ScriptedOpener(FakeResponse(401, "no")))
        self.assertEqual((result.status, result.error), ("unauthorized", "HTTP 401"))
        result = post_otlp("http://h", "p", "s", {}, opener=ScriptedOpener(urllib.error.URLError("x")))
        self.assertEqual(result.status, "failed")


if __name__ == "__main__":
    unittest.main()
