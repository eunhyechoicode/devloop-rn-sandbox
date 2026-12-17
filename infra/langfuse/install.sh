#!/usr/bin/env bash
# Install a local Langfuse (self-hosted, Docker Compose) for testing.
# Based on the "Langfuse-Multimodal" Confluence guide, section 2 (new single-host install).
#
# Usage:  bash infra/langfuse/install.sh            # installs into ~/langfuse/lf-local
#         LANGFUSE_DIR=/some/path bash install.sh   # installs into /some/path/lf-local
#
# - Runs in a clean environment so shell LANGFUSE_* variables can't override .env
#   (Compose gives shell variables precedence over .env).
# - Binds every published port to 127.0.0.1 (web 3000, MinIO 9090, AI Gateway 3031).
# - Generates secrets into lf-local/.env. Never commit that file; back it up safely.
# - Refuses to install inside a git working tree, so secrets can't land in a repo.

set -eu

LANGFUSE_VERSION="v4.98.0"
LANGFUSE_IMAGE_TAG="4.98.0"

# Re-run once in a clean environment.
if [ -z "${LF_INSTALL_CLEAN_ENV:-}" ]; then
  exec env -i \
    HOME="$HOME" USER="${USER:-$(id -un)}" \
    PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin" \
    LANGFUSE_DIR="${LANGFUSE_DIR:-$HOME/langfuse}" \
    LF_INSTALL_CLEAN_ENV=1 \
    bash "$0" "$@"
fi

umask 077

mkdir -p "$LANGFUSE_DIR"
cd "$LANGFUSE_DIR"
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Refusing to install inside a git working tree: $LANGFUSE_DIR" >&2
  exit 1
fi

docker compose version
if [ -e lf-local ]; then
  echo "$LANGFUSE_DIR/lf-local already exists. Not touching an existing install." >&2
  exit 1
fi

git clone --depth 1 --branch "$LANGFUSE_VERSION" https://github.com/langfuse/langfuse.git lf-local
cd lf-local
test ! -e .env

PG=$(openssl rand -hex 16)
MINIO=$(openssl rand -hex 16)
cat > .env <<ENV
LANGFUSE_IMAGE_TAG=$LANGFUSE_IMAGE_TAG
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

# The upstream compose file publishes web (3000), MinIO (9090) and the AI Gateway (3031)
# on all interfaces. Bind them to localhost only.
sed -e 's/- 3000:3000/- 127.0.0.1:3000:3000/' \
    -e 's/- 9090:9000/- 127.0.0.1:9090:9000/' \
    -e 's/- \${LANGFUSE_AI_GATEWAY_PORT/- 127.0.0.1:${LANGFUSE_AI_GATEWAY_PORT/' \
    docker-compose.yml > compose.local.yml
grep -q '127.0.0.1:3000:3000' compose.local.yml
grep -q '127.0.0.1:9090:9000' compose.local.yml
grep -qF '127.0.0.1:${LANGFUSE_AI_GATEWAY_PORT' compose.local.yml
if grep -nE '^ +- "?(\$\{|[0-9]+:)' compose.local.yml; then
  echo "A published port is still open on all interfaces (see above). Aborting." >&2
  exit 1
fi

docker compose -f compose.local.yml config --quiet
docker compose -f compose.local.yml up -d
docker compose -f compose.local.yml ps

echo
echo "Langfuse $LANGFUSE_IMAGE_TAG is starting in $LANGFUSE_DIR/lf-local."
echo "First boot can take a few minutes. Check: curl -s http://127.0.0.1:3000/api/public/health"
