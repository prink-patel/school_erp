#!/usr/bin/env bash
set -euo pipefail

BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/shivvilon}"
STORAGE_ROOT="${LOCAL_STORAGE_ROOT:-/var/lib/shivvilon/storage}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
TARGET_DIR="${BACKUP_ROOT}/${TIMESTAMP}"

mkdir -p "${TARGET_DIR}"

echo "[1/2] Backing up MongoDB Replica Set..."
docker exec shivvilon-mongodb mongodump --oplog --archive="${TARGET_DIR}/mongodb.archive.gz" --gzip || \
  mongodump --oplog --archive="${TARGET_DIR}/mongodb.archive.gz" --gzip

echo "[2/2] Backing up Contabo Local Document Storage..."
tar -czf "${TARGET_DIR}/storage.tar.gz" -C "${STORAGE_ROOT}" .

echo "Backup completed at ${TARGET_DIR}"
