#!/usr/bin/env bash
set -euo pipefail

# Script Backup Otomatis per Klien UMKM (PostgreSQL + Folder Uploads)
# Pemakaian:
#   ./deploy/backup-client.sh satemasyudi /var/backups/umkm
#
# Rekomendasi Cron Harian (pukul 02:30 WIB):
#   30 2 * * * /path/to/repo/deploy/backup-client.sh satemasyudi /var/backups/umkm >> /var/log/umkm-backup.log 2>&1

CLIENT_SLUG="${1:-}"
BACKUP_ROOT="${2:-/var/backups/umkm}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

if [[ -z "$CLIENT_SLUG" ]]; then
  echo "Usage: $0 <CLIENT_SLUG> [BACKUP_ROOT]"
  exit 1
fi

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
TARGET_DIR="${BACKUP_ROOT}/${CLIENT_SLUG}"
mkdir -p "$TARGET_DIR"

DB_CONTAINER="${CLIENT_SLUG}_db"
UPLOADS_VOLUME="${CLIENT_SLUG}_uploads_data"

# Read DB user/name directly from the running container environment
DB_USER="$(docker exec "$DB_CONTAINER" printenv POSTGRES_USER)"
DB_NAME="$(docker exec "$DB_CONTAINER" printenv POSTGRES_DB)"

echo "[$(date -Iseconds)] Mulai backup klien '${CLIENT_SLUG}'..."

# 1. Dump PostgreSQL (gzip)
docker exec "$DB_CONTAINER" pg_dump -U "$DB_USER" -d "$DB_NAME" \
  | gzip -9 > "${TARGET_DIR}/${CLIENT_SLUG}_db_${TIMESTAMP}.sql.gz"

# 2. Archive volume /app/uploads (logo, hero, menu, artikel)
docker run --rm \
  -v "${UPLOADS_VOLUME}:/data:ro" \
  -v "${TARGET_DIR}:/backup" \
  alpine tar -czf "/backup/${CLIENT_SLUG}_uploads_${TIMESTAMP}.tar.gz" -C /data .

# 3. Hapus backup lebih lama dari RETENTION_DAYS
find "$TARGET_DIR" -type f -name "${CLIENT_SLUG}_*" -mtime "+${RETENTION_DAYS}" -delete

echo "[$(date -Iseconds)] Selesai! Tersimpan di ${TARGET_DIR}"
