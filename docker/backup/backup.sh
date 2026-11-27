#!/bin/sh
# Daily backup, sized for small disks:
# - Database: a compressed dump every day, the last 7 kept (usually well under 1 MB each).
# - Images: a new archive only when an image was added, changed or removed; the last 2 kept.
set -eu
stamp=$(date +%Y-%m-%d_%H%M)
cd /backups

PGPASSWORD="$POSTGRES_PASSWORD" pg_dump -h db -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -Z 9 -f "db_${stamp}.dump.part"
mv "db_${stamp}.dump.part" "db_${stamp}.dump"
ls -1t db_*.dump 2>/dev/null | tail -n +8 | xargs -r rm -f

now=$(ls -lR /uploads | md5sum | cut -d' ' -f1)
if [ "$now" != "$(cat .uploads.sum 2>/dev/null)" ]; then
  tar -czf "uploads_${stamp}.tar.gz.part" -C /uploads .
  mv "uploads_${stamp}.tar.gz.part" "uploads_${stamp}.tar.gz"
  echo "$now" > .uploads.sum
  ls -1t uploads_*.tar.gz 2>/dev/null | tail -n +3 | xargs -r rm -f
fi

rm -f ./*.part
echo "Backup finished: db_${stamp}.dump ($(du -sh /backups | cut -f1) used in total)"
