#!/bin/sh
set -e
free_kb=$(df -Pk /app/uploads 2>/dev/null | awk 'NR==2 {print $4}')
if [ -n "$free_kb" ] && [ "$free_kb" -lt 102400 ]; then
  echo "WARNING: only $((free_kb / 1024)) MB of disk space left. Free some space on the server (docker image prune -a)."
fi
echo "Applying database migrations..."
node scripts/migrate.mjs || { echo "STOPPED: database tables could not be prepared (see the message above)."; exit 1; }
echo "Preparing a new database if needed..."
node prisma/seed.mjs --only-if-empty || { echo "STOPPED: the starting content could not be created (see the message above)."; exit 1; }
echo "Starting the site..."
exec node server.js
