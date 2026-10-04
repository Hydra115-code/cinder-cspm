#!/usr/bin/env bash
set -euo pipefail

AWS_ENDPOINT="${FLOCI_AWS_ENDPOINT:-http://127.0.0.1:4566}"
GCP_ENDPOINT="${FLOCI_GCP_ENDPOINT:-http://127.0.0.1:4588}"

aws_health="$(curl --fail-with-body --silent --show-error "$AWS_ENDPOINT/_floci/health")"
gcp_health="$(curl --fail-with-body --silent --show-error "$GCP_ENDPOINT/_floci-gcp/health")"

curl --fail-with-body --silent --show-error -X PUT "$AWS_ENDPOINT/cinder-smoke-bucket" >/dev/null
aws_buckets="$(curl --fail-with-body --silent --show-error "$AWS_ENDPOINT/")"
gcp_buckets="$(curl --fail-with-body --silent --show-error "$GCP_ENDPOINT/storage/v1/b?project=floci-local")"

[[ "$aws_health" == *'"s3":"running"'* ]]
[[ "$gcp_health" == *'"gcs":"running"'* ]]
[[ "$gcp_health" == *'"compute":"running"'* ]]
[[ "$aws_buckets" == *'cinder-smoke-bucket'* ]]
[[ "$gcp_buckets" == *'storage#buckets'* ]]

echo "Floci AWS: S3 disponible y escritura local confirmada."
echo "Floci GCP: GCS y Compute disponibles."
