#!/usr/bin/env bash
# Stop the local Langfuse started by up.sh. Data volumes are kept.
# Pass --volumes to delete all Langfuse data as well (cannot be undone).
set -euo pipefail

if [ -z "${LF_CLEAN_ENV:-}" ]; then
  exec env -i LF_CLEAN_ENV=1 HOME="$HOME" USER="${USER:-$(id -un)}" \
    PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin" \
    LF_DIR="${LF_DIR:-$HOME/langfuse}" bash "$0" "$@"
fi

# Callers such as "sudo -u manta" may start us in a folder we cannot read.
cd "$HOME"

cd "${LF_DIR:-$HOME/langfuse}/lf-local"
if [ "${1:-}" = "--volumes" ]; then
  docker compose -f compose.local.yml down --volumes
else
  docker compose -f compose.local.yml down
fi
