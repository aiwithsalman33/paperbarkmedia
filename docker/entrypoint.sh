#!/bin/sh
set -e
echo "Applying database migrations..."
node node_modules/prisma/build/index.js migrate deploy
echo "Preparing a new database if needed..."
node prisma/seed.mjs --only-if-empty
echo "Starting the site..."
exec node server.js
