#!/usr/bin/env bash
set -euo pipefail

NAMESPACE="${NAMESPACE:-volunteer-management}"
POD_NAME="${MYSQL_POD:-mysql-0}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="${BACKUP_DIR}/vms_backup_${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

echo "Starting logical backup from ${NAMESPACE}/${POD_NAME} -> ${BACKUP_FILE}"
kubectl exec -n "${NAMESPACE}" "${POD_NAME}" -- sh -c \
  'mysqldump --single-transaction --routines --triggers --databases "$MYSQL_DATABASE" -u root -p"$MYSQL_ROOT_PASSWORD"' \
  | gzip > "${BACKUP_FILE}"

echo "Backup completed successfully: ${BACKUP_FILE}"
