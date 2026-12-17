#!/usr/bin/env bash
set -euo pipefail

NAMESPACE="${1:-volunteer-management}"
DB_PASSWORD="${DB_PASSWORD:-vms_k8s_dev_password}"
ROOT_PASSWORD="${ROOT_PASSWORD:-vms_k8s_dev_root_password}"
APP_KEY="${APP_KEY:-base64:2fl+Ktvkfl+Fuz4Qp/A75G2RTiWVA/ZoKZvp6fiiM10=}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

kubectl apply -f "${SCRIPT_DIR}/../namespace.yaml"

kubectl create secret generic mysql-secret -n "${NAMESPACE}" \
  --from-literal=MYSQL_DATABASE=volunteer_management \
  --from-literal=MYSQL_USER=vms_user \
  --from-literal=MYSQL_PASSWORD="${DB_PASSWORD}" \
  --from-literal=MYSQL_ROOT_PASSWORD="${ROOT_PASSWORD}" \
  --dry-run=client -o yaml | kubectl apply -f -

kubectl create secret generic backend-secret -n "${NAMESPACE}" \
  --from-literal=APP_KEY="${APP_KEY}" \
  --from-literal=DB_USERNAME=vms_user \
  --from-literal=DB_PASSWORD="${DB_PASSWORD}" \
  --from-literal=AWS_ACCESS_KEY_ID="" \
  --from-literal=AWS_SECRET_ACCESS_KEY="" \
  --from-literal=AWS_BUCKET="" \
  --from-literal=AWS_ENDPOINT="" \
  --dry-run=client -o yaml | kubectl apply -f -

echo "Local Kubernetes secrets applied in namespace '${NAMESPACE}'."
