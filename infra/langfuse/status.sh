#!/bin/bash
# Show the state of the local Langfuse started by up.sh: containers, health, recent logs.
# Read-only. Log lines that look like they mention secrets are dropped, and passwords
# inside URLs (scheme://user:password@host) are replaced by ***.
#
# Usage: infra/langfuse/status.sh [--dir DIR]
#   --dir  the folder given to up.sh (default: ~/langfuse of the account running this)
# Nothing is read from the caller's environment.
set -euo pipefail

# Start again in an empty environment. The marker argument is only ever added here; the
# sudo rule allows no arguments, so a sudo caller cannot skip this step.
if [ "${1:-}" != "--lf-clean-env" ]; then
  exec /usr/bin/env -i /bin/bash "$0" --lf-clean-env "$@"
fi
shift

PATH=/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin
export PATH

# HOME, USER and LOGNAME of the account running this script. The file lies next to this script and
# needs the same protection; without it the script stops here.
# shellcheck source=infra/langfuse/account-env.sh
. "$(dirname "$0")/account-env.sh"

usage() {
  echo "Usage: $0 [--dir DIR]" >&2
  exit 2
}
LF_DIR="$HOME/langfuse"
while [ $# -gt 0 ]; do
  case "$1" in
    --dir) [ $# -ge 2 ] || usage; LF_DIR=$2; shift 2 ;;
    *) usage ;;
  esac
done
case "$LF_DIR" in
  /*) ;;
  *) echo "ERROR: --dir must be an absolute path" >&2; exit 2 ;;
esac

# Callers such as "sudo -u docker-user" may start us in a folder we cannot read.
cd "$HOME"

SRC="$LF_DIR/lf-local"
if [ ! -f "$SRC/compose.local.yml" ]; then
  echo "Langfuse is not installed in $LF_DIR (no lf-local/compose.local.yml); run up.sh."
  exit 1
fi
cd "$SRC"
docker compose -f compose.local.yml ps
echo
echo "Health: $(curl -fsS -m 5 http://127.0.0.1:3000/api/public/health 2>&1 || echo 'not reachable')"
echo
echo "Recent web/worker logs:"
docker compose -f compose.local.yml logs --no-color --tail 30 langfuse-web langfuse-worker 2>&1 \
  | grep -viE 'password|secret|token|api[_-]?key|authorization' \
  | sed -E 's#(://[^:/@ ]*:)[^@ ]*@#\1***@#g' || true
