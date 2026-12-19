#!/usr/bin/env bash
# edges-observe: run the Manus Studio Langfuse poller once.
# Loads the host-local env file (0600, outside any repository), then runs
# export_langfuse.py with the same Python. Extra arguments go to the poller.
set -u

ENV_FILE="${EDGES_OBSERVE_ENV:-$HOME/.config/edges/observe/manus.env}"
if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck disable=SC1090
  . "$ENV_FILE"
  set +a
fi

DIR="$(cd "$(dirname "$0")" && pwd)"
PYTHON="${EDGES_OBSERVE_PYTHON:-python3}"
exec "$PYTHON" "$DIR/export_langfuse.py" "$@"
