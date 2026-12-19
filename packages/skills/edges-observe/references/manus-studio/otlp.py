"""Minimal OTLP/HTTP JSON sender for Langfuse. Standard library only.

Same endpoint and auth as `packages/observation/langfuse_sink`: OTLP JSON to
`<host>/api/public/otel/v1/traces`, HTTP Basic `public:secret`. This copy keeps
the skill runnable from an npm install, where `langfuse_sink` is not shipped.
The User-Agent is `edges-observe/1`: Cloudflare rejects urllib's default.
"""

from __future__ import annotations

import base64
import json
import os
import urllib.error
import urllib.request
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from typing import Any

USER_AGENT = "edges-observe/1"
TRACE_PATH = "/api/public/otel/v1/traces"
INGESTION_VERSION = "4"
_TIMEOUT_SECONDS = 15.0


@dataclass(frozen=True)
class PostResult:
    """`sent`, `unauthorized`, or `failed` with a short token in `error`."""

    status: str
    error: str | None = None


def langfuse_config(environ: Mapping[str, str] | None = None) -> tuple[str, str, str] | None:
    """`(host, public, secret)` or None. `LANGFUSE_HOST` wins over `LANGFUSE_BASE_URL`."""
    env = os.environ if environ is None else environ
    host = (env.get("LANGFUSE_HOST") or env.get("LANGFUSE_BASE_URL") or "").strip().rstrip("/")
    public = (env.get("LANGFUSE_PUBLIC_KEY") or "").strip()
    secret = (env.get("LANGFUSE_SECRET_KEY") or "").strip()
    if not host or not public or not secret:
        return None
    return host, public, secret


def post_otlp(
    host: str,
    public_key: str,
    secret_key: str,
    payload: Mapping[str, Any],
    *,
    opener: Callable[..., Any] | None = None,
) -> PostResult:
    token = base64.b64encode(f"{public_key}:{secret_key}".encode()).decode("ascii")
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    request = urllib.request.Request(
        f"{host.rstrip('/')}{TRACE_PATH}",
        data=body,
        method="POST",
        headers={
            "Authorization": f"Basic {token}",
            "Content-Type": "application/json",
            "User-Agent": USER_AGENT,
            "x-langfuse-ingestion-version": INGESTION_VERSION,
        },
    )
    open_fn = opener or urllib.request.urlopen
    try:
        with open_fn(request, timeout=_TIMEOUT_SECONDS) as response:
            response.read()
            code = int(getattr(response, "status", None) or response.getcode())
    except urllib.error.HTTPError as exc:
        if exc.fp is not None:
            exc.read()
        code = int(exc.code)
    except Exception as exc:  # noqa: BLE001 - reported as a token, never raised
        return PostResult("failed", type(exc).__name__)
    if 200 <= code < 300:
        return PostResult("sent")
    if code in (401, 403):
        return PostResult("unauthorized", f"HTTP {code}")
    return PostResult("failed", f"HTTP {code}")


__all__ = ["PostResult", "langfuse_config", "post_otlp"]
