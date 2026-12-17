#!/usr/bin/env bash
# Show the state of the local Langfuse started by up.sh: containers, health, recent logs.
# Read-only. Log lines that look like they mention secrets are dropped.
set -euo pipefail

if [ -z "${LF_CLEAN_ENV:-}" ]; then
  exec env -i LF_CLEAN_ENV=1 HOME="$HOME" USER="${USER:-$(id -un)}" \
    PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin" \
    LF_DIR="${LF_DIR:-$HOME/langfuse}" bash "$0" "$@"
fi

# Callers such as "sudo -u manta" may start us in a folder we cannot read.
cd "$HOME"

cd "${LF_DIR:-$HOME/langfuse}/lf-local"
docker compose -f compose.local.yml ps
echo
echo "Health: $(curl -fsS -m 5 http://127.0.0.1:3000/api/public/health 2>&1 || echo 'not reachable')"
echo
echo "Recent web/worker logs:"
docker compose -f compose.local.yml logs --no-color --tail 30 langfuse-web langfuse-worker 2>&1 \
  | grep -viE 'password|secret|token|api[_-]?key|authorization' || true
