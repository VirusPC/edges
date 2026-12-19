#!/usr/bin/env bash
# edges-observe: install the Manus Studio Langfuse poller as a macOS launchd job.
#
# Copies the scripts to a stable host-local directory (so skill updates do not
# break the job), creates an empty 0600 env file, writes a LaunchAgent and
# loads it. Idempotent: re-running replaces the plist and reloads the job.
#
#   install.sh [--interval 300] [--prefix DIR] [--env-file FILE]
#              [--no-load] [--uninstall] [--dry-run]
#
# No secret is read, written, or printed here. Linux: use the same
# run-langfuse.sh from cron instead; --no-load --prefix writes the scripts only.
set -euo pipefail

LABEL="com.edges.observe.manus-langfuse"
SRC_DIR="$(cd "$(dirname "$0")" && pwd)"
PREFIX="$HOME/.local/share/edges/observe/bin/manus-studio"
ENV_FILE="$HOME/.config/edges/observe/manus.env"
LOG_DIR="$HOME/Library/Logs/edges-observe"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
INTERVAL=300
LOAD=1
UNINSTALL=0
DRY_RUN=0
FILES=(manus_common.py manus_api.py turns.py otlp.py pull_session.py export_langfuse.py run-langfuse.sh run-session.sh)

usage() { sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'; }

while [ $# -gt 0 ]; do
  case "$1" in
    --interval) INTERVAL="$2"; shift 2 ;;
    --prefix) PREFIX="$2"; shift 2 ;;
    --env-file) ENV_FILE="$2"; shift 2 ;;
    --no-load) LOAD=0; shift ;;
    --uninstall) UNINSTALL=1; shift ;;
    --dry-run) DRY_RUN=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "unknown option: $1" >&2; usage; exit 2 ;;
  esac
done

run() {
  if [ "$DRY_RUN" = "1" ]; then echo "+ $*"; else "$@"; fi
}

xml_escape() {
  printf '%s' "$1" | sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g'
}

unload() {
  if launchctl print "gui/$(id -u)/$LABEL" >/dev/null 2>&1; then
    run launchctl bootout "gui/$(id -u)/$LABEL"
  fi
}

if [ "$UNINSTALL" = "1" ]; then
  unload
  run rm -f "$PLIST"
  echo "uninstalled $LABEL (scripts kept at $PREFIX; env file kept at $ENV_FILE)"
  exit 0
fi

if ! [[ "$INTERVAL" =~ ^[0-9]+$ ]] || [ "$INTERVAL" -lt 60 ]; then
  echo "--interval must be an integer >= 60" >&2
  exit 2
fi

run mkdir -p "$PREFIX" "$(dirname "$ENV_FILE")" "$LOG_DIR" "$(dirname "$PLIST")"
for file in "${FILES[@]}"; do
  run install -m 0755 "$SRC_DIR/$file" "$PREFIX/$file"
done

if [ ! -f "$ENV_FILE" ]; then
  run install -m 0600 /dev/null "$ENV_FILE"
  echo "created $ENV_FILE (0600); fill MANUS_API_KEY and the LANGFUSE_* values before loading"
fi

if [ "$LOAD" = "0" ] || [ "$(uname -s)" != "Darwin" ]; then
  echo "scripts installed at $PREFIX; not loaded (--no-load or non-macOS)"
  exit 0
fi

PLIST_BODY="<?xml version=\"1.0\" encoding=\"UTF-8\"?>
<!DOCTYPE plist PUBLIC \"-//Apple//DTD PLIST 1.0//EN\" \"http://www.apple.com/DTDs/PropertyList-1.0.dtd\">
<plist version=\"1.0\">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>$(xml_escape "$PREFIX/run-langfuse.sh")</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>EDGES_OBSERVE_ENV</key><string>$(xml_escape "$ENV_FILE")</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>StartInterval</key><integer>$INTERVAL</integer>
  <key>StandardOutPath</key><string>$(xml_escape "$LOG_DIR/manus-langfuse.log")</string>
  <key>StandardErrorPath</key><string>$(xml_escape "$LOG_DIR/manus-langfuse.err.log")</string>
</dict>
</plist>
"

if [ "$DRY_RUN" = "1" ]; then
  echo "+ write $PLIST"
else
  unload
  printf '%s' "$PLIST_BODY" > "$PLIST"
  chmod 0644 "$PLIST"
fi
run launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "loaded $LABEL every ${INTERVAL}s; logs: $LOG_DIR"
echo "status: launchctl print gui/$(id -u)/$LABEL | head"
