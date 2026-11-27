#!/usr/bin/env bash
set -euo pipefail

CONTAINER_NAME="${CINDER_POSTGRES_CONTAINER:-cinder-postgres}"
VOLUME_NAME="${CINDER_POSTGRES_VOLUME:-cinder-postgres-data}"
HOST_PORT="${CINDER_POSTGRES_PORT:-5432}"
IMAGE="${CINDER_POSTGRES_IMAGE:-docker.io/library/postgres:17-alpine}"

exists() {
  podman container exists "$CONTAINER_NAME"
}

wait_ready() {
  for _ in $(seq 1 30); do
    if podman exec "$CONTAINER_NAME" pg_isready -U cinder -d cinder >/dev/null 2>&1; then
      echo "PostgreSQL listo en 127.0.0.1:$HOST_PORT."
      exit 0
    fi
    sleep 1
  done
  echo "PostgreSQL no estuvo listo después de 30 segundos." >&2
  exit 1
}

case "${1:-status}" in
  start)
    if exists; then
      podman start "$CONTAINER_NAME" >/dev/null
    else
      podman volume create "$VOLUME_NAME" >/dev/null
      podman run --detach \
        --name "$CONTAINER_NAME" \
        --publish "127.0.0.1:$HOST_PORT:5432" \
        --env POSTGRES_USER=cinder \
        --env POSTGRES_PASSWORD=cinder_local \
        --env POSTGRES_DB=cinder \
        --volume "$VOLUME_NAME:/var/lib/postgresql/data" \
        "$IMAGE" >/dev/null
    fi
    wait_ready
    ;;
  wait)
    wait_ready
    ;;
  status)
    if exists; then
      podman ps --all --filter "name=^${CONTAINER_NAME}$" --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
    else
      echo "PostgreSQL local no está creado."
    fi
    ;;
  stop)
    if exists; then podman stop "$CONTAINER_NAME" >/dev/null; fi
    ;;
  reset)
    if exists; then podman rm --force "$CONTAINER_NAME" >/dev/null; fi
    podman volume rm "$VOLUME_NAME" >/dev/null 2>&1 || true
    echo "Contenedor y volumen local de PostgreSQL eliminados."
    ;;
  *)
    echo "Uso: scripts/postgres.sh {start|wait|status|stop|reset}" >&2
    exit 2
    ;;
esac
