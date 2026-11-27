#!/usr/bin/env bash

set -Eeuo pipefail

readonly DEMO_DATABASE_URL="${DATABASE_URL:-postgresql://cinder:cinder_local@127.0.0.1:5432/cinder}"
readonly WEBHOOK_URL="${CINDER_ALERT_WEBHOOK_URL:-http://127.0.0.1:3200/cinder}"

child_pids=()

stop_children() {
  if ((${#child_pids[@]} > 0)); then
    kill "${child_pids[@]}" 2>/dev/null || true
    wait "${child_pids[@]}" 2>/dev/null || true
  fi
}

shutdown() {
  local exit_code=$?
  trap - EXIT INT TERM
  echo
  echo "Deteniendo los procesos de la demostración..."
  stop_children
  pnpm floci:stop >/dev/null 2>&1 || true
  pnpm db:stop >/dev/null 2>&1 || true
  echo "Demostración detenida; el volumen de PostgreSQL se conservó."
  exit "$exit_code"
}

if curl --silent --fail --max-time 1 http://127.0.0.1:3100/api/v1/health >/dev/null 2>&1; then
  echo "Cinder ya está activo en http://127.0.0.1:3000/."
  echo "Detén la sesión existente antes de ejecutar nuevamente pnpm demo."
  exit 1
fi

trap shutdown EXIT INT TERM

echo "[1/6] Iniciando PostgreSQL..."
pnpm db:start

echo "[2/6] Aplicando migraciones..."
DATABASE_URL="$DEMO_DATABASE_URL" pnpm db:migrate

echo "[3/6] Iniciando Floci para AWS y GCP..."
pnpm floci:start

echo "[4/6] Cargando el escenario GCP vulnerable controlado..."
pnpm floci:scenario:vulnerable

echo "[5/6] Iniciando webhook y API..."
pnpm webhook:receiver &
child_pids+=("$!")

CINDER_PERSISTENCE=postgres \
DATABASE_URL="$DEMO_DATABASE_URL" \
CINDER_ALERT_WEBHOOK_URL="$WEBHOOK_URL" \
CINDER_ALERT_MIN_SEVERITY=HIGH \
pnpm api:floci &
child_pids+=("$!")

echo "[6/6] Iniciando la interfaz..."
VITE_DATA_SOURCE=api pnpm dev &
child_pids+=("$!")

echo
echo "Cinder está listo para la demostración."
echo "Interfaz: http://127.0.0.1:3000/#/connect"
echo "API:      http://127.0.0.1:3100/api/v1/health"
echo "Webhook:  http://127.0.0.1:3200/cinder"
echo "Presiona Ctrl+C para detener todo."

wait
