#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

scripts/floci.sh wait all
scripts/floci-smoke.sh
scripts/floci-scenario.sh vulnerable
node --import tsx scripts/verify-floci-detection.ts 4
scripts/floci-scenario.sh safe
node --import tsx scripts/verify-floci-detection.ts 0

echo "Pruebas de integración Floci completadas: AWS smoke + GCP vulnerable/seguro."
