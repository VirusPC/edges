#!/usr/bin/env bash
# edges-observe: pull Manus Studio session traces for one window.
# Loads the host-local env file (0600, outside any repository), then runs
# pull_session.py with the same Python. Arguments (--from/--to) go to the puller.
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
exec "$PYTHON" "$DIR/pull_session.py" "$@"
