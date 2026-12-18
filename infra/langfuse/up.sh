#!/bin/bash
# Install (first run) and start a local Langfuse with Docker Compose.
#
# Uses the upstream Docker Compose setup, with two local changes so the stack stays private:
#   - every published port is bound to 127.0.0.1 (web 3000, MinIO 9090, AI Gateway 3031, ...)
#   - everything runs in an empty environment, so LANGFUSE_* and other variables exported
#     by the caller cannot override .env (Compose gives the shell precedence).
#
# Usage: infra/langfuse/up.sh [--dir DIR] [--version X.Y.Z]
#   --dir      where the Langfuse clone and its .env live (default: ~/langfuse of the account
#              that runs the script), outside git
#   --version  Langfuse release for the first install (default: 4.98.0). Later runs use the
#              installed release and stop if a different one is asked for.
# Nothing is read from the caller's environment. The sudo rule in README.md allows no
# arguments, so sudo callers always get the defaults.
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
  echo "Usage: $0 [--dir DIR] [--version X.Y.Z]" >&2
  exit 2
}
LF_DIR="$HOME/langfuse"
VERSION=""
while [ $# -gt 0 ]; do
  case "$1" in
    --dir) [ $# -ge 2 ] || usage; LF_DIR=$2; shift 2 ;;
    --version) [ $# -ge 2 ] || usage; VERSION=$2; shift 2 ;;
    *) usage ;;
  esac
done
case "$LF_DIR" in
  /*) ;;
  *) echo "ERROR: --dir must be an absolute path" >&2; exit 2 ;;
esac
if [ -n "$VERSION" ] && ! [[ $VERSION =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "ERROR: --version must look like 4.98.0" >&2
  exit 2
fi
DEFAULT_VERSION=4.98.0

# Callers such as "sudo -u docker-user" may start us in a folder we cannot read.
cd "$HOME"

umask 077
SRC="$LF_DIR/lf-local"
COMPOSE=(docker compose -f compose.local.yml)

docker compose version
docker info --format 'Docker engine {{.ServerVersion}}' >/dev/null

# 1. Clone into a temporary folder and move it into place only when complete, so an
#    interrupted clone is simply redone on the next run.
if [ ! -d "$SRC" ]; then
  mkdir -p "$LF_DIR"
  rm -rf "$SRC.partial"
  git clone --depth 1 --branch "v${VERSION:-$DEFAULT_VERSION}" \
    https://github.com/langfuse/langfuse.git "$SRC.partial"
  mv "$SRC.partial" "$SRC"
fi
cd "$SRC"
rm -f .env.tmp

# One secret of $1 random bytes as hex; stops the script if openssl fails or prints nothing.
secret() {
  local secret_hex
  secret_hex=$(openssl rand -hex "$1") || secret_hex=""
  if ! [[ $secret_hex =~ ^[0-9a-f]+$ ]] || [ ${#secret_hex} -ne $(($1 * 2)) ]; then
    echo "ERROR: openssl rand failed; no .env written" >&2
    exit 1
  fi
  printf '%s' "$secret_hex"
}

# 2. .env: reuse it, or create it when the clone has none (e.g. after an interrupted first run).
if [ -f .env ]; then
  installed=$(sed -n 's/^LANGFUSE_IMAGE_TAG=//p' .env)
  if [ -z "$installed" ]; then
    echo "ERROR: $SRC/.env has no LANGFUSE_IMAGE_TAG" >&2
    exit 1
  fi
  if [ -n "$VERSION" ] && [ "$VERSION" != "$installed" ]; then
    echo "ERROR: Langfuse $installed is installed in $SRC, but --version $VERSION was asked for." >&2
    echo "This script does not upgrade. Run it without --version to start $installed, or follow" >&2
    echo "the Langfuse upgrade notes yourself." >&2
    exit 1
  fi
  echo "Reusing $SRC and its .env (Langfuse $installed)"
else
  # Volumes without the .env that created them would not open with new passwords.
  volumes=$(docker volume ls -q --filter "label=com.docker.compose.project=lf-local")
  if [ -n "$volumes" ]; then
    echo "ERROR: $SRC has no .env, but Langfuse data volumes exist:" >&2
    echo "$volumes" >&2
    echo "Restore the old .env, or delete the volumes (all data is lost) and run again." >&2
    exit 1
  fi
  tag=$(git describe --tags --exact-match HEAD)
  TAG=${tag#v}
  if [ -n "$VERSION" ] && [ "$VERSION" != "$TAG" ]; then
    echo "ERROR: $SRC is a clone of $tag, but --version $VERSION was asked for." >&2
    echo "Remove $SRC (it holds no data yet) and run again." >&2
    exit 1
  fi
  PG=$(secret 16)
  MINIO=$(secret 16)
  SALT=$(secret 16)
  ENCRYPTION_KEY=$(secret 32)
  NEXTAUTH_SECRET=$(secret 32)
  CLICKHOUSE_PASSWORD=$(secret 16)
  REDIS_AUTH=$(secret 16)
  cat > .env.tmp <<ENV
LANGFUSE_IMAGE_TAG=$TAG
NEXTAUTH_URL=http://localhost:3000
DATABASE_URL=postgresql://postgres:$PG@postgres:5432/postgres
POSTGRES_PASSWORD=$PG
SALT=$SALT
ENCRYPTION_KEY=$ENCRYPTION_KEY
NEXTAUTH_SECRET=$NEXTAUTH_SECRET
CLICKHOUSE_PASSWORD=$CLICKHOUSE_PASSWORD
REDIS_AUTH=$REDIS_AUTH
MINIO_ROOT_PASSWORD=$MINIO
LANGFUSE_S3_EVENT_UPLOAD_SECRET_ACCESS_KEY=$MINIO
LANGFUSE_S3_MEDIA_UPLOAD_SECRET_ACCESS_KEY=$MINIO
LANGFUSE_S3_BATCH_EXPORT_SECRET_ACCESS_KEY=$MINIO
ENV
  mv .env.tmp .env
  echo "Created $SRC/.env for Langfuse $TAG (secrets, not printed)"
fi

# Bind the ports that docker-compose.yml publishes on all interfaces to 127.0.0.1.
# ${LANGFUSE_AI_GATEWAY_PORT} below is matched literally in the file, not expanded (SC2016).
# shellcheck disable=SC2016
sed -e 's/- 3000:3000/- 127.0.0.1:3000:3000/' \
    -e 's/- 9090:9000/- 127.0.0.1:9090:9000/' \
    -e 's/- \${LANGFUSE_AI_GATEWAY_PORT/- 127.0.0.1:${LANGFUSE_AI_GATEWAY_PORT/' \
    docker-compose.yml > compose.local.yml
grep -q '127.0.0.1:3000:3000' compose.local.yml
grep -q '127.0.0.1:9090:9000' compose.local.yml

# Every published port must end up on 127.0.0.1. The rendered config holds the secrets from
# .env, so it is kept in a variable and only port numbers and addresses are ever printed.
# port_bindings reads `docker compose config` and prints "<published> <host_ip>" for each
# entry of every `ports:` list ("*" when no host_ip is set, i.e. all interfaces).
port_bindings() {
  awk '
    function flush() {
      if (item) print (pub == "" ? "?" : pub) " " (hip == "" ? "*" : hip)
      item = 0; pub = ""; hip = ""
    }
    {
      match($0, /^ */); ind = RLENGTH; line = substr($0, ind + 1)
      if (inports && line != "" && ind <= pind) { flush(); inports = 0 }
      if (!inports) {
        if (line == "ports:") { inports = 1; pind = ind; dash = -1 }
        next
      }
      if (line ~ /^- / && (dash < 0 || ind == dash)) { flush(); dash = ind; item = 1; line = substr(line, 3) }
      if (line ~ /^host_ip: /) { hip = substr(line, 10); gsub(/"/, "", hip) }
      if (line ~ /^published: /) { pub = substr(line, 12); gsub(/"/, "", pub) }
    }
    END { flush() }
  '
}
config=$("${COMPOSE[@]}" config)
bindings=$(printf '%s\n' "$config" | port_bindings)
unset config
if [ -z "$bindings" ]; then
  echo "ERROR: docker compose config shows no published ports; expected web on 127.0.0.1:3000" >&2
  exit 1
fi
published=$(printf '%s\n' "$bindings" | wc -l | tr -d ' ')
not_local=$(printf '%s\n' "$bindings" | grep -v ' 127\.0\.0\.1$' || true)
if [ -n "$not_local" ]; then
  echo "ERROR: these published ports are not bound to 127.0.0.1 (published host_ip):" >&2
  printf '%s\n' "$not_local" >&2
  exit 1
fi
echo "All $published published ports are bound to 127.0.0.1"

"${COMPOSE[@]}" up -d

echo "Waiting for http://127.0.0.1:3000/api/public/health (up to 10 minutes)..."
for _ in $(seq 1 120); do
  if health=$(curl -fsS -m 5 http://127.0.0.1:3000/api/public/health 2>/dev/null); then
    echo "$health"
    "${COMPOSE[@]}" ps
    exit 0
  fi
  sleep 5
done
"${COMPOSE[@]}" ps
echo "ERROR: Langfuse web did not become healthy; check: (cd $SRC && docker compose -f compose.local.yml logs langfuse-web langfuse-worker)" >&2
exit 1
