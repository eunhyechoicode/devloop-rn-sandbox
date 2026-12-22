#!/bin/bash
# Start the agentplay session viewer, on demand, to review a Story. agentplay reads the
# agents' session logs read-only and serves them on 127.0.0.1 only. Stop it with Ctrl-C.
# It runs agentplay through uvx at a pinned version, with AGENTPLAY_NO_NETWORK=1.
# Reach it from a laptop through the ssh tunnel this script prints.
#
# Usage: tools/agentplay/view.sh [--since SINCE]
#   --since  how far back to show sessions, as agentplay reads it (default: 7d)
set -euo pipefail

AGENTPLAY_VERSION=0.2.6
VIEWER_PORT=7317

usage() {
  echo "Usage: $0 [--since SINCE]" >&2
  exit 2
}
since=7d
if [ $# -eq 2 ] && [ "$1" = --since ]; then
  since=$2
elif [ $# -ne 0 ]; then
  usage
fi
# An empty value, or an option in its place, is a --since without a value.
case "$since" in
  '' | -*) usage ;;
esac

# A connect probe with bash's own /dev/tcp: it succeeds only while something listens.
if (: <"/dev/tcp/127.0.0.1/$VIEWER_PORT") 2>/dev/null; then
  echo "ERROR: something already listens on 127.0.0.1:$VIEWER_PORT (a viewer still running?); stop it first." >&2
  exit 1
fi

echo "On your laptop, open a tunnel:"
echo "  ssh -N -L $VIEWER_PORT:127.0.0.1:$VIEWER_PORT <user>@<host>"
echo "then browse to:"
echo "  http://127.0.0.1:$VIEWER_PORT"
AGENTPLAY_NO_NETWORK=1 exec uvx "agentplay@$AGENTPLAY_VERSION" view --no-open --since "$since" --agents claude-code,codex
