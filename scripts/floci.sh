#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FLOCI_BIN="${FLOCI_BIN:-$HOME/.local/bin/floci}"
PODMAN_SOCKET="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}/podman/podman.sock"

export PATH="$REPO_ROOT/scripts/bin:$PATH"
export DOCKER_HOST="${DOCKER_HOST:-unix://$PODMAN_SOCKET}"
export FLOCI_NO_UPDATE_CHECK=1

if [[ ! -x "$FLOCI_BIN" ]]; then
  echo "No se encontró Floci en $FLOCI_BIN. Instálalo con: curl -fsSL https://floci.io/install.sh | FLOCI_INSTALL_DIR=\"$HOME/.local/bin\" sh" >&2
  exit 1
fi

command="${1:-status}"
product="${2:-all}"

run_aws() {
  "$FLOCI_BIN" aws "$@" --container cinder-floci-aws
}

run_gcp() {
  "$FLOCI_BIN" gcp "$@" --container cinder-floci-gcp
}

case "$command:$product" in
  start:aws)
    run_aws start --detach --image docker.io/floci/floci:latest
    ;;
  start:gcp)
    # Compute Engine is documented on main but not exposed by stable 0.9.0 yet.
    run_gcp start --detach --image docker.io/floci/floci-gcp:nightly
    ;;
  start:all)
    "$0" start aws
    "$0" start gcp
    ;;
  stop:aws) run_aws stop ;;
  stop:gcp) run_gcp stop ;;
  stop:all)
    "$0" stop aws
    "$0" stop gcp
    ;;
  reset:aws) run_aws stop --remove ;;
  reset:gcp) run_gcp stop --remove ;;
  reset:all)
    "$0" reset aws
    "$0" reset gcp
    ;;
  status:aws) run_aws status ;;
  status:gcp) run_gcp status ;;
  status:all)
    "$0" status aws
    "$0" status gcp
    ;;
  doctor:aws) run_aws doctor ;;
  doctor:gcp) run_gcp doctor ;;
  doctor:all)
    "$0" doctor aws
    "$0" doctor gcp
    ;;
  wait:aws) run_aws wait --timeout 60s ;;
  wait:gcp) run_gcp wait --timeout 60s ;;
  wait:all)
    "$0" wait aws
    "$0" wait gcp
    ;;
  env:aws) run_aws env ;;
  env:gcp) run_gcp env ;;
  *)
    echo "Uso: scripts/floci.sh {start|stop|reset|status|doctor|wait|env} {aws|gcp|all}" >&2
    exit 2
    ;;
esac
