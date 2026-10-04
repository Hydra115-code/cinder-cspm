#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENDPOINT="${FLOCI_GCP_ENDPOINT:-http://127.0.0.1:4588}"
PROJECT_ID="${FLOCI_GCP_PROJECT_ID:-floci-local}"
SCENARIO="${1:-vulnerable}"

request() {
  local method="$1"
  local path="$2"
  local body="${3:-}"
  if [[ -n "$body" ]]; then
    curl --fail-with-body --silent --show-error -X "$method" "$ENDPOINT$path" \
      -H 'Content-Type: application/json' --data "$body" >/dev/null
  else
    curl --fail-with-body --silent --show-error -X "$method" "$ENDPOINT$path" >/dev/null
  fi
}

"$REPO_ROOT/scripts/floci.sh" reset gcp >/dev/null 2>&1 || true
"$REPO_ROOT/scripts/floci.sh" start gcp
"$REPO_ROOT/scripts/floci.sh" wait gcp

request POST "/compute/v1/projects/$PROJECT_ID/global/networks" \
  '{"name":"default","autoCreateSubnetworks":false}'

request POST "/v1/projects/$PROJECT_ID/serviceAccounts" \
  "{\"accountId\":\"cinder-worker\",\"serviceAccount\":{\"displayName\":\"Cinder Worker\"}}"

case "$SCENARIO" in
  vulnerable)
    request POST "/storage/v1/b?project=$PROJECT_ID" \
      '{"name":"cinder-vulnerable-public","location":"US"}'
    request PUT "/storage/v1/b/cinder-vulnerable-public/iam" \
      '{"bindings":[{"role":"roles/storage.objectViewer","members":["allUsers"]}]}'
    request POST "/compute/v1/projects/$PROJECT_ID/global/firewalls" \
      "{\"name\":\"allow-ssh-public\",\"network\":\"projects/$PROJECT_ID/global/networks/default\",\"sourceRanges\":[\"0.0.0.0/0\"],\"allowed\":[{\"IPProtocol\":\"tcp\",\"ports\":[\"22\",\"3389\"]}]}"
    request POST "/compute/v1/projects/$PROJECT_ID/zones/us-central1-a/disks" \
      "{\"name\":\"sensitive-data\",\"sizeGb\":\"10\",\"type\":\"projects/$PROJECT_ID/zones/us-central1-a/diskTypes/pd-standard\"}"
    request POST "/v1/projects/$PROJECT_ID:setIamPolicy" \
      "{\"policy\":{\"bindings\":[{\"role\":\"roles/editor\",\"members\":[\"serviceAccount:cinder-worker@$PROJECT_ID.iam.gserviceaccount.com\"]}]}}"
    echo "Escenario vulnerable listo en Floci GCP: se esperan 4 hallazgos."
    ;;
  safe)
    request POST "/storage/v1/b?project=$PROJECT_ID" \
      '{"name":"cinder-private-data","location":"US"}'
    request PUT "/storage/v1/b/cinder-private-data/iam" \
      '{"bindings":[{"role":"roles/storage.objectViewer","members":["group:security@example.com"]}]}'
    request POST "/compute/v1/projects/$PROJECT_ID/global/firewalls" \
      "{\"name\":\"allow-ssh-admin\",\"network\":\"projects/$PROJECT_ID/global/networks/default\",\"sourceRanges\":[\"203.0.113.10/32\"],\"allowed\":[{\"IPProtocol\":\"tcp\",\"ports\":[\"22\"]}]}"
    request POST "/compute/v1/projects/$PROJECT_ID/zones/us-central1-a/disks" \
      "{\"name\":\"cmek-data\",\"sizeGb\":\"10\",\"type\":\"projects/$PROJECT_ID/zones/us-central1-a/diskTypes/pd-standard\",\"diskEncryptionKey\":{\"kmsKeyName\":\"projects/$PROJECT_ID/locations/global/keyRings/cinder/cryptoKeys/disk\"}}"
    request POST "/v1/projects/$PROJECT_ID:setIamPolicy" \
      "{\"policy\":{\"bindings\":[{\"role\":\"roles/viewer\",\"members\":[\"serviceAccount:cinder-worker@$PROJECT_ID.iam.gserviceaccount.com\"]}]}}"
    echo "Escenario seguro listo en Floci GCP: se esperan 0 hallazgos."
    ;;
  *)
    echo "Uso: scripts/floci-scenario.sh {vulnerable|safe}" >&2
    exit 2
    ;;
esac
