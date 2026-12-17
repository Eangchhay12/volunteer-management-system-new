# MySQL 8 Backup & Restore Guide

## 1. Persistence Architecture

- **Local Development (Docker Compose)**: Uses the named Docker volume `vms_mysql_data` mounted at `/var/lib/mysql`.
- **Kubernetes (Development / Staging)**: Uses a `StatefulSet` (`mysql`) with a `volumeClaimTemplates` `PersistentVolumeClaim` (`mysql-data-mysql-0`, 10Gi), ensuring database files survive pod restarts and rescheduling onto other worker nodes (when backed by network/cluster-attached storage).
- **Important High Availability Note**: A single-replica MySQL `StatefulSet` provides **storage persistence and automated pod recovery**, **not** high availability or zero-downtime failover. For production workloads, migrate to:
  - A **Managed MySQL service** (AWS RDS Multi-AZ, Google Cloud SQL HA, Azure Database for MySQL), or
  - A **Clustered Kubernetes database operator** (e.g., Oracle MySQL Operator with InnoDB Cluster / Group Replication across 3+ nodes).

---

## 2. Logical Backups (Docker Compose)

### Create Backup
```bash
docker exec vms_mysql sh -c \
  'mysqldump --single-transaction --routines --triggers --databases "$MYSQL_DATABASE" -u root -p"$MYSQL_ROOT_PASSWORD"' \
  | gzip > vms_dev_backup_$(date +%Y%m%d_%H%M%S).sql.gz
```

### Restore Backup
```bash
gunzip -c vms_dev_backup_YYYYMMDD_HHMMSS.sql.gz | docker exec -i vms_mysql sh -c \
  'mysql -u root -p"$MYSQL_ROOT_PASSWORD"'
```

---

## 3. Logical Backups (Kubernetes StatefulSet)

Helper scripts are included in `kubernetes/scripts/`:

### Create Backup
```bash
chmod +x kubernetes/scripts/backup-mysql.sh
./kubernetes/scripts/backup-mysql.sh
```
On Windows PowerShell:
```powershell
$ts = Get-Date -Format "yyyyMMdd_HHmmss"
kubectl exec -n volunteer-management mysql-0 -- sh -c 'mysqldump --single-transaction --routines --triggers --databases "$MYSQL_DATABASE" -u root -p"$MYSQL_ROOT_PASSWORD"' > "vms_backup_$ts.sql"
```

### Restore Backup
```bash
chmod +x kubernetes/scripts/restore-mysql.sh
./kubernetes/scripts/restore-mysql.sh ./backups/vms_backup_YYYYMMDD_HHMMSS.sql.gz
```

---

## 4. Production Automated Backups

For production clusters:
1. **Managed Database Snapshots**: Enable automated daily snapshots + Point-in-Time Recovery (PITR) binlogs in your cloud provider.
2. **Kubernetes CronJob Backups**: Schedule a `CronJob` running `mysqldump` and uploading encrypted archives (`gzip` + SSE-S3/KMS) to an off-cluster S3-compatible bucket with lifecycle retention policies.
3. **Regular Restore Drills**: Periodically test restoring backups into the `volunteer-management-staging` namespace to verify RTO/RPO and schema integrity.
