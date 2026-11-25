#!/bin/sh
# Database dump plus uploaded images. Keeps 14 days of each.
set -eu
stamp=$(date +%Y-%m-%d_%H%M)
dump="/backups/db_${stamp}.dump"
files="/backups/uploads_${stamp}.tar.gz"

PGPASSWORD="$POSTGRES_PASSWORD" pg_dump -h db -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f "${dump}.part"
mv "${dump}.part" "$dump"
tar -czf "${files}.part" -C /uploads .
mv "${files}.part" "$files"

find /backups -name '*.part' -mtime +1 -delete
find /backups \( -name 'db_*.dump' -o -name 'uploads_*.tar.gz' \) -mtime +13 -delete

echo "Backup finished: ${dump}"
