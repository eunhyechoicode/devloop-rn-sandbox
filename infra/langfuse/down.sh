#!/bin/bash
# Stop the local Langfuse started by up.sh. Data volumes are kept.
#
# Usage: infra/langfuse/down.sh [--dir DIR] [--volumes]
#   --dir      the folder given to up.sh (default: ~/langfuse of the account running this)
#   --volumes  also delete all Langfuse data (cannot be undone)
# Nothing is read from the caller's environment. The sudo rule in README.md allows no
# arguments, so "--volumes" stays with the account that owns Docker.
set -euo pipefail

# Start again in an empty environment. The marker argument is only ever added here; the
# sudo rule allows no arguments, so a sudo caller cannot skip this step.
if [ "${1:-}" != "--lf-clean-env" ]; then
  exec /usr/bin/env -i /bin/bash "$0" --lf-clean-env "$@"
fi
shift

PATH=/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin
export PATH

# Home folder from the account record of the account running this script, never from $HOME.
account_home() {
  local home_dir=""
  if [ -x /usr/bin/dscl ]; then
    home_dir=$(/usr/bin/dscl . -read "/Users/$1" NFSHomeDirectory | /usr/bin/sed -n 's/^NFSHomeDirectory: //p')
  else
    home_dir=$(/usr/bin/getent passwd "$1" | /usr/bin/cut -d: -f6)
  fi
  if [ -z "$home_dir" ] || [ ! -d "$home_dir" ]; then
    echo "ERROR: no home folder for account $1 in the account record" >&2
    exit 1
  fi
  printf '%s\n' "$home_dir"
}
LF_USER=$(/usr/bin/id -un)
HOME=$(account_home "$LF_USER")
USER=$LF_USER
LOGNAME=$LF_USER
export HOME USER LOGNAME

usage() {
  echo "Usage: $0 [--dir DIR] [--volumes]" >&2
  exit 2
}
LF_DIR="$HOME/langfuse"
VOLUMES=""
while [ $# -gt 0 ]; do
  case "$1" in
    --dir) [ $# -ge 2 ] || usage; LF_DIR=$2; shift 2 ;;
    --volumes) VOLUMES=1; shift ;;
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
  echo "Langfuse is not installed in $LF_DIR (no lf-local/compose.local.yml); run up.sh. Nothing to stop."
  exit 0
fi
cd "$SRC"
if [ -n "$VOLUMES" ]; then
  docker compose -f compose.local.yml down --volumes
else
  docker compose -f compose.local.yml down
fi
