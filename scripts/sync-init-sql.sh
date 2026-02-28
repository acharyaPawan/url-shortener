#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="${ROOT_DIR}/backend"
DRIZZLE_DIR="${BACKEND_DIR}/drizzle"
OUTPUT_FILE="${ROOT_DIR}/infra/docker/postgres/init.sql"

cd "${ROOT_DIR}"

echo "Generating latest Drizzle SQL migrations..."
pnpm --filter backend exec drizzle-kit generate

if ! ls "${DRIZZLE_DIR}"/*.sql >/dev/null 2>&1; then
  echo "No SQL migrations found in ${DRIZZLE_DIR}. Aborting." >&2
  exit 1
fi

tmp_file="$(mktemp)"
trap 'rm -f "${tmp_file}"' EXIT

{
  echo "-- Auto-generated from backend/drizzle migrations."
  echo "-- Run: pnpm run db:init-sql:sync"
  echo

  find "${DRIZZLE_DIR}" -maxdepth 1 -name '*.sql' -print | sort | while read -r sql_file; do
    relative_file="${sql_file#${ROOT_DIR}/}"
    echo "-- Source: ${relative_file}"
    sed -E 's/[[:space:]]*--> statement-breakpoint[[:space:]]*//g' "${sql_file}"
    echo
  done
} >"${tmp_file}"

mv "${tmp_file}" "${OUTPUT_FILE}"

echo "Synced ${OUTPUT_FILE}"
