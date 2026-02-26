#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ROOT_DIR}/.env"

# Defaults can be overridden via .env or process env.
DB_CONTAINER_NAME="${DB_CONTAINER_NAME:-url-shortener-postgres}"
DB_IMAGE="${DB_IMAGE:-postgres:18-alpine}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${POSTGRES_DB:-url_shortener}"
DB_USER="${POSTGRES_USER:-postgres}"
DB_PASSWORD="${POSTGRES_PASSWORD:-postgres}"
DB_VOLUME="${DB_VOLUME:-url_shortener_postgres18_data}"
DB_DATA_ROOT="${DB_DATA_ROOT:-/var/lib/postgresql}"

if [[ -f "${ENV_FILE}" ]]; then
  set -a
  # shellcheck source=/dev/null
  source "${ENV_FILE}"
  set +a
fi

# Re-evaluate values after sourcing .env.
DB_CONTAINER_NAME="${DB_CONTAINER_NAME:-url-shortener-postgres}"
DB_IMAGE="${DB_IMAGE:-postgres:18-alpine}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${POSTGRES_DB:-url_shortener}"
DB_USER="${POSTGRES_USER:-postgres}"
DB_PASSWORD="${POSTGRES_PASSWORD:-postgres}"
DB_VOLUME="${DB_VOLUME:-url_shortener_postgres18_data}"
DB_DATA_ROOT="${DB_DATA_ROOT:-/var/lib/postgresql}"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required but was not found in PATH." >&2
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "Docker daemon is not running. Start Docker and retry." >&2
  exit 1
fi

container_exists() {
  docker ps -a --format '{{.Names}}' | grep -Fxq "${DB_CONTAINER_NAME}"
}

wait_for_db() {
  local retries=30
  local delay_seconds=1

  while (( retries > 0 )); do
    if docker exec "${DB_CONTAINER_NAME}" pg_isready -U "${DB_USER}" -d "${DB_NAME}" >/dev/null 2>&1; then
      return 0
    fi
    retries=$((retries - 1))
    sleep "${delay_seconds}"
  done

  echo "Postgres did not become ready in time." >&2
  return 1
}

if container_exists; then
  echo "Starting existing Postgres container '${DB_CONTAINER_NAME}'..."
  docker start "${DB_CONTAINER_NAME}" >/dev/null || true
else
  echo "Creating and starting Postgres container '${DB_CONTAINER_NAME}'..."
  docker run -d \
    --name "${DB_CONTAINER_NAME}" \
    -e POSTGRES_USER="${DB_USER}" \
    -e POSTGRES_PASSWORD="${DB_PASSWORD}" \
    -e POSTGRES_DB="${DB_NAME}" \
    -p "${DB_PORT}:5432" \
    -v "${DB_VOLUME}:${DB_DATA_ROOT}" \
    "${DB_IMAGE}" >/dev/null
fi

echo "Waiting for Postgres to accept connections..."
wait_for_db

echo "Postgres is ready."
echo "Connection string:"
echo "postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}"
