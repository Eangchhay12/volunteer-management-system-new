#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 <path-to-backup.sql.gz>"
  exit 1
fi

BACKUP_FILE="$1"
NAMESPACE="${NAMESPACE:-volunteer-management}"
POD_NAME="${MYSQL_POD:-mysql-0}"

if [ ! -f "${BACKUP_FILE}" ]; then
  echo "Backup file not found: ${BACKUP_FILE}"
  exit 1
fi

echo "Restoring ${BACKUP_FILE} into ${NAMESPACE}/${POD_NAME}..."
gunzip -c "${BACKUP_FILE}" | kubectl exec -i -n "${NAMESPACE}" "${POD_NAME}" -- sh -c \
  'mysql -u root -p"$MYSQL_ROOT_PASSWORD"'

echo "Restore completed successfully."
