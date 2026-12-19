"""Read-only Manus API v2 client for edges-observe.

Standard library only. The API key is read from the environment and never
logged, echoed, or stored. Only `task.list` and `task.listMessages` are used.

Environment:
- `MANUS_API_KEY` (required)
- `MANUS_API_BASE_URL` (default `https://api.manus.ai`)
- `MANUS_API_HEADER` (default `x-manus-api-key`; a chat-scoped temporary key
  needs `x-sandbox-token` and its own base URL, for smoke tests only)
"""

from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Callable, Mapping
from typing import Any

from manus_common import scan_should_stop

DEFAULT_BASE_URL = "https://api.manus.ai"
DEFAULT_HEADER = "x-manus-api-key"
USER_AGENT = "edges-observe/1"
_TIMEOUT_SECONDS = 30.0
_AUTH_CODES = {"unauthorized", "permission_denied", "invalid_api_key", "token_expired"}


class ManusError(Exception):
    """Base class. `reason` is a short token safe to write into pull.json."""

    reason = "api_error"


class ManusAuthError(ManusError):
    reason = "unauthorized"

    def __init__(self, message: str, *, reason: str | None = None) -> None:
        super().__init__(message)
        if reason:
            self.reason = reason


class ManusUnreachableError(ManusError):
    reason = "unreachable"


class ManusApiError(ManusError):
    def __init__(self, message: str, *, status: int | None = None, reason: str = "api_error") -> None:
        super().__init__(message)
        self.status = status
        self.reason = reason


def client_from_env(
    environ: Mapping[str, str] | None = None,
    *,
    opener: Callable[..., Any] | None = None,
    sleep: Callable[[float], None] = time.sleep,
) -> ManusClient:
    """Raises `ManusAuthError` when `MANUS_API_KEY` is missing or blank."""
    env = os.environ if environ is None else environ
    key = (env.get("MANUS_API_KEY") or "").strip()
    if not key:
        raise ManusAuthError("MANUS_API_KEY is not set", reason="no-key")
    return ManusClient(
        key,
        base_url=(env.get("MANUS_API_BASE_URL") or "").strip() or DEFAULT_BASE_URL,
        header_name=(env.get("MANUS_API_HEADER") or "").strip() or DEFAULT_HEADER,
        opener=opener,
        sleep=sleep,
    )


class ManusClient:
    def __init__(
        self,
        api_key: str,
        *,
        base_url: str = DEFAULT_BASE_URL,
        header_name: str = DEFAULT_HEADER,
        opener: Callable[..., Any] | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._key = api_key
        self._base = base_url.rstrip("/")
        self._header = header_name
        self._opener = opener or urllib.request.urlopen
        self._sleep = sleep

    @property
    def base_url(self) -> str:
        return self._base

    def get(self, path: str, params: Mapping[str, Any] | None = None) -> dict[str, Any]:
        query = {k: v for k, v in (params or {}).items() if v is not None}
        url = f"{self._base}{path}"
        if query:
            url += "?" + urllib.parse.urlencode(query)
        status, body, headers = self._request(url)
        if status in (401, 403):
            raise ManusAuthError(f"{path}: HTTP {status}")
        if status == 429:
            self._sleep(_retry_after(headers))
            status, body, headers = self._request(url)
            if status == 429:
                raise ManusApiError(f"{path}: rate limited", status=429, reason="rate_limited")
        if status < 200 or status >= 300:
            raise ManusApiError(f"{path}: HTTP {status}", status=status)
        try:
            data = json.loads(body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise ManusApiError(f"{path}: non-JSON body") from exc
        if not isinstance(data, dict) or data.get("ok") is not True:
            error = data.get("error") if isinstance(data, dict) else None
            code = str((error or {}).get("code") or "") if isinstance(error, dict) else ""
            if code in _AUTH_CODES:
                raise ManusAuthError(f"{path}: {code}")
            raise ManusApiError(f"{path}: {code or 'not ok'}")
        return data

    def list_tasks(self, *, cursor: str | None = None, limit: int = 100) -> dict[str, Any]:
        return self.get("/v2/task.list", {"limit": limit, "cursor": cursor, "order": "desc"})

    def list_messages(
        self,
        task_id: str,
        *,
        cursor: str | None = None,
        start_event_id: str | None = None,
        limit: int = 200,
        verbose: bool = True,
    ) -> dict[str, Any]:
        return self.get(
            "/v2/task.listMessages",
            {
                "task_id": task_id,
                "limit": limit,
                "cursor": None if start_event_id else cursor,
                "start_event_id": start_event_id,
                "order": "asc",
                "verbose": "true" if verbose else "false",
            },
        )

    def _request(self, url: str) -> tuple[int, bytes, Mapping[str, str]]:
        request = urllib.request.Request(
            url,
            method="GET",
            headers={self._header: self._key, "Accept": "application/json", "User-Agent": USER_AGENT},
        )
        try:
            with self._opener(request, timeout=_TIMEOUT_SECONDS) as response:
                status = getattr(response, "status", None) or response.getcode()
                headers = getattr(response, "headers", {}) or {}
                return int(status), response.read(), headers
        except urllib.error.HTTPError as exc:
            body = exc.read() if exc.fp is not None else b""
            return int(exc.code), body, exc.headers or {}
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            raise ManusUnreachableError(f"{type(exc).__name__}") from None


def _retry_after(headers: Mapping[str, str]) -> float:
    try:
        value = float((headers.get("Retry-After") or "").strip())
    except ValueError:
        value = 60.0
    return min(max(value, 1.0), 120.0)


def scan_tasks(
    client: ManusClient,
    *,
    lo_ms: int,
    stale_pages: int = 2,
    max_tasks: int = 2000,
) -> tuple[list[dict[str, Any]], str, int]:
    """Page `task.list` (newest created first). Returns `(tasks, scan_stop, pages)`.

    `task.list` has no time filter. An old task can still be active, so the
    scan stops only after `stale_pages` consecutive pages whose tasks were all
    last active before `lo_ms`, or at `max_tasks`. `scan_stop` is `stale`,
    `cap`, or `end`. Callers still filter by activity before fetching messages.
    """
    tasks: list[dict[str, Any]] = []
    cursor: str | None = None
    stale = 0
    pages = 0
    while True:
        page = client.list_tasks(cursor=cursor, limit=100)
        pages += 1
        rows = [row for row in page.get("data") or [] if isinstance(row, dict) and row.get("id")]
        tasks.extend(rows)
        stop, stale = scan_should_stop(rows, lo_ms=lo_ms, stale_pages=stale_pages, stale_so_far=stale)
        if len(tasks) >= max_tasks:
            return tasks, "cap", pages
        if stop:
            return tasks, "stale" if stale else "end", pages
        next_cursor = page.get("next_cursor")
        if not page.get("has_more") or not isinstance(next_cursor, str) or not next_cursor:
            return tasks, "end", pages
        cursor = next_cursor


__all__ = [
    "DEFAULT_BASE_URL",
    "DEFAULT_HEADER",
    "ManusApiError",
    "ManusAuthError",
    "ManusClient",
    "ManusError",
    "ManusUnreachableError",
    "client_from_env",
    "scan_tasks",
]
