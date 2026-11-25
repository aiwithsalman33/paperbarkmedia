#!/bin/sh
# Nginx cannot start without a certificate, and Let's Encrypt needs Nginx running first.
# So: use a temporary self-signed one until the real one exists, then switch automatically.
mkdir -p /etc/nginx/certs
use() {
  live="/etc/letsencrypt/live/${DOMAIN}"
  if [ -f "$live/fullchain.pem" ]; then
    cp -L "$live/fullchain.pem" /etc/nginx/certs/fullchain.pem
    cp -L "$live/privkey.pem" /etc/nginx/certs/privkey.pem
  elif [ ! -f /etc/nginx/certs/fullchain.pem ]; then
    openssl req -x509 -nodes -newkey rsa:2048 -days 30 -subj "/CN=${DOMAIN}" -keyout /etc/nginx/certs/privkey.pem -out /etc/nginx/certs/fullchain.pem 2>/dev/null
  fi
}
use
( while sleep 6h; do use; nginx -s reload; done ) &
