#!/usr/bin/env bash

set -Eeuo pipefail

readonly REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
readonly VALIDATION_DATABASE_URL="${DATABASE_URL:-postgresql://cinder:cinder_local@127.0.0.1:5432/cinder}"
readonly VALIDATION_OUTPUT_DIR="$REPO_ROOT/output/validation"
readonly VALIDATION_STARTED_AT="$(date -u +'%Y-%m-%dT%H:%M:%SZ')"
readonly VALIDATION_STAMP="$(date -u +'%Y%m%dT%H%M%SZ')"
readonly VALIDATION_LOG="$VALIDATION_OUTPUT_DIR/core-validation-$VALIDATION_STAMP.log"
readonly VALIDATION_SUMMARY="$VALIDATION_OUTPUT_DIR/core-validation-$VALIDATION_STAMP.json"

validation_status="failed"
validation_start_epoch="$(date +%s)"

mkdir -p "$VALIDATION_OUTPUT_DIR"
exec > >(tee -a "$VALIDATION_LOG") 2>&1

cleanup() {
  local exit_code=$?
  local finished_at duration_seconds
  finished_at="$(date -u +'%Y-%m-%dT%H:%M:%SZ')"
  duration_seconds="$(( $(date +%s) - validation_start_epoch ))"

  if [[ "${CINDER_VALIDATION_KEEP_SERVICES:-0}" != "1" ]]; then
    pnpm floci:stop >/dev/null 2>&1 || true
    pnpm db:stop >/dev/null 2>&1 || true
  fi

  printf '{\n  "schemaVersion": 1,\n  "status": "%s",\n  "startedAt": "%s",\n  "finishedAt": "%s",\n  "durationSeconds": %s,\n  "log": "%s"\n}\n' \
    "$validation_status" \
    "$VALIDATION_STARTED_AT" \
    "$finished_at" \
    "$duration_seconds" \
    "$(basename "$VALIDATION_LOG")" > "$VALIDATION_SUMMARY"

  cp "$VALIDATION_LOG" "$VALIDATION_OUTPUT_DIR/latest.log"
  cp "$VALIDATION_SUMMARY" "$VALIDATION_OUTPUT_DIR/latest.json"

  echo
  echo "Estado final: $validation_status"
  echo "Resumen: $VALIDATION_SUMMARY"
  echo "Registro: $VALIDATION_LOG"
  exit "$exit_code"
}

trap cleanup EXIT INT TERM

run_step() {
  local label="$1"
  shift
  local step_start step_duration
  step_start="$(date +%s)"
  echo
  echo "[$label] Inicio"
  "$@"
  step_duration="$(( $(date +%s) - step_start ))"
  echo "[$label] Completado en ${step_duration}s"
}

cd "$REPO_ROOT"

echo "Validación integral del núcleo de Cinder-CSPM"
echo "Inicio UTC: $VALIDATION_STARTED_AT"

run_step "1/10 Tipado estático" pnpm lint
run_step "2/10 Pruebas unitarias" pnpm test
run_step "3/10 Compilación de producción" pnpm build
run_step "4/10 Flujo funcional HTTP" pnpm test:system
run_step "5/10 Inicio de PostgreSQL" pnpm db:start
run_step "6/10 Migraciones PostgreSQL" env DATABASE_URL="$VALIDATION_DATABASE_URL" pnpm db:migrate
run_step "7/10 Persistencia e historial" env DATABASE_URL="$VALIDATION_DATABASE_URL" pnpm test:postgres
run_step "8/10 Inicio de Floci" pnpm floci:start
run_step "9/10 Escenarios Floci vulnerable y seguro" pnpm test:floci
run_step "10/10 Entrega HTTP del webhook" pnpm test:webhook

if [[ "${CINDER_VALIDATE_GCP_REAL:-0}" == "1" ]]; then
  run_step "Comprobación GCP real de sólo lectura" pnpm validate:gcp
fi

validation_status="passed"
