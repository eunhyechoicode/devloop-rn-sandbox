#!/usr/bin/env bash
# Install (first run) and start a local Langfuse with Docker Compose.
#
# Follows section 2 of the "Langfuse-Multimodal" doc, with two local changes:
#   - every published port is bound to 127.0.0.1 (web 3000, MinIO 9090, AI Gateway 3031, ...)
#   - compose runs in a clean environment, so LANGFUSE_* and other variables exported
#     by the login shell cannot override .env (Compose gives the shell precedence).
#
# Usage: infra/langfuse/up.sh
#   LF_DIR      where the Langfuse clone and its .env live (default: ~/langfuse), outside git
#   LF_VERSION  Langfuse release (default: 4.98.0)
set -euo pipefail

# Re-run in a clean environment, keeping only what this script needs.
if [ -z "${LF_CLEAN_ENV:-}" ]; then
  exec env -i LF_CLEAN_ENV=1 HOME="$HOME" USER="${USER:-$(id -un)}" \
    PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin" \
    LF_DIR="${LF_DIR:-$HOME/langfuse}" LF_VERSION="${LF_VERSION:-4.98.0}" \
    bash "$0" "$@"
fi

# Callers such as "sudo -u manta" may start us in a folder we cannot read.
cd "$HOME"

umask 077
LF_DIR="${LF_DIR:-$HOME/langfuse}"
LF_VERSION="${LF_VERSION:-4.98.0}"
SRC="$LF_DIR/lf-local"
COMPOSE=(docker compose -f compose.local.yml)

docker compose version
docker info --format 'Docker engine {{.ServerVersion}}' >/dev/null

if [ ! -d "$SRC" ]; then
  mkdir -p "$LF_DIR"
  git clone --depth 1 --branch "v$LF_VERSION" https://github.com/langfuse/langfuse.git "$SRC"
  cd "$SRC"
  test ! -e .env
  PG=$(openssl rand -hex 16)
  MINIO=$(openssl rand -hex 16)
  cat > .env <<ENV
LANGFUSE_IMAGE_TAG=$LF_VERSION
NEXTAUTH_URL=http://localhost:3000
DATABASE_URL=postgresql://postgres:$PG@postgres:5432/postgres
POSTGRES_PASSWORD=$PG
SALT=$(openssl rand -hex 16)
ENCRYPTION_KEY=$(openssl rand -hex 32)
NEXTAUTH_SECRET=$(openssl rand -hex 32)
CLICKHOUSE_PASSWORD=$(openssl rand -hex 16)
REDIS_AUTH=$(openssl rand -hex 16)
MINIO_ROOT_PASSWORD=$MINIO
LANGFUSE_S3_EVENT_UPLOAD_SECRET_ACCESS_KEY=$MINIO
LANGFUSE_S3_MEDIA_UPLOAD_SECRET_ACCESS_KEY=$MINIO
LANGFUSE_S3_BATCH_EXPORT_SECRET_ACCESS_KEY=$MINIO
ENV
  echo "Created $SRC/.env (secrets, not printed)"
else
  cd "$SRC"
  test -f .env || { echo "ERROR: $SRC exists but has no .env" >&2; exit 1; }
  echo "Reusing $SRC and its .env"
fi

# Bind the ports that docker-compose.yml publishes on all interfaces to 127.0.0.1.
sed -e 's/- 3000:3000/- 127.0.0.1:3000:3000/' \
    -e 's/- 9090:9000/- 127.0.0.1:9090:9000/' \
    -e 's/- \${LANGFUSE_AI_GATEWAY_PORT/- 127.0.0.1:${LANGFUSE_AI_GATEWAY_PORT/' \
    docker-compose.yml > compose.local.yml
grep -q '127.0.0.1:3000:3000' compose.local.yml
grep -q '127.0.0.1:9090:9000' compose.local.yml

# Every published port must end up on 127.0.0.1.
"${COMPOSE[@]}" config --quiet
published=$("${COMPOSE[@]}" config | grep -c 'published:' || true)
local_only=$("${COMPOSE[@]}" config | grep -c 'host_ip: 127.0.0.1' || true)
if [ "$published" != "$local_only" ]; then
  echo "ERROR: $published published ports, only $local_only bound to 127.0.0.1" >&2
  "${COMPOSE[@]}" config | grep -B2 -A3 'published:' | grep -vE 'PASSWORD|SECRET|KEY|AUTH' >&2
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
