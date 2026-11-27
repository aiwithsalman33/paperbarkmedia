#!/usr/bin/env bash
# Installs or updates Paper Bark Media on the VPS. Run as root (or with sudo). Safe to run again:
# content, images and backups are kept; only the app is replaced with the newest version.
#
#   First time:  copy your settings to the server as /root/paperbark.env, then run this script.
#   Updates:     run it again.
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/paperbark}"
REPO_URL="${REPO_URL:-https://github.com/aiwithsalman33/paperbarkmedia.git}"
BRANCH="${BRANCH:-main}"
COMPOSE="docker compose -p paperbark -f docker-compose.yml"

say() { printf '\n\033[1m==> %s\033[0m\n' "$*"; }
fail() { printf '\n\033[31mStopped: %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || fail "run as root, or with sudo."
command -v docker >/dev/null || fail "Docker is not installed."
docker compose version >/dev/null 2>&1 || fail "the Docker Compose plugin is missing."
docker network inspect dokploy-network >/dev/null 2>&1 || fail "the network 'dokploy-network' was not found. This setup uses the Traefik that Dokploy installs."
command -v git >/dev/null || { say "Installing git"; (apt-get update -qq && apt-get install -y -qq git) >/dev/null; }

say "Checking free disk space"
root_dir=$(docker info -f '{{.DockerRootDir}}' 2>/dev/null || echo /)
[ -d "$root_dir" ] || root_dir=/
free_mb=$(df -Pm "$root_dir" 2>/dev/null | awk 'NR==2 {print $4}' || true)
echo "${free_mb:-unknown} MB free ($root_dir)"
if [ -n "${free_mb:-}" ] && [ "$free_mb" -lt 450 ] && ! docker image inspect ghcr.io/aiwithsalman33/paperbarkmedia:latest >/dev/null 2>&1; then
  fail "less than 450 MB free. Remove unused images first: docker image prune -a   (or switch on Docker cleanup in Dokploy)."
fi

say "Getting the latest code"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" fetch -q --depth 1 origin "$BRANCH"
  git -C "$APP_DIR" reset -q --hard "origin/$BRANCH"
else
  git clone -q --depth 1 --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
fi
cd "$APP_DIR"
mkdir -p ../files/backups

if [ -f /root/paperbark.env ]; then
  say "Using the settings from /root/paperbark.env"
  install -m 600 /root/paperbark.env .env
  rm -f /root/paperbark.env
fi
[ -f .env ] || fail "no settings. Copy .env.production to the server as /root/paperbark.env and run again."
chmod 600 .env
grep -q '^DOMAIN=.\+' .env || fail "DOMAIN is empty in the settings."
grep -q '^POSTGRES_PASSWORD=.\+' .env || fail "POSTGRES_PASSWORD is empty in the settings."
DOMAIN=$(grep '^DOMAIN=' .env | cut -d= -f2- | tr -d '"')

say "Downloading the app"
$COMPOSE pull -q

say "Starting (the first start also creates the tables, the admin and the starting content)"
$COMPOSE up -d --remove-orphans --wait --wait-timeout 300 || { $COMPOSE logs --tail 60 app; fail "the app did not become healthy. The lines marked STOPPED, WARNING or [migrate] above show why."; }

say "Checking https://$DOMAIN"
ok=""
for _ in $(seq 1 30); do
  code=$(curl -sk -o /dev/null -w '%{http_code}' --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/api/health" || true)
  [ "$code" = 200 ] && { ok=1; break; }
  sleep 2
done
if [ -n "$ok" ]; then
  echo "The site answers through Traefik."
else
  echo "Traefik does not route $DOMAIN here yet (last answer: ${code:-none})."
  echo "If the Dokploy panel has $DOMAIN attached to another service, remove it there, then run this script again."
fi

say "Cleaning up old app versions"
docker image prune -f >/dev/null

$COMPOSE ps --format 'table {{.Service}}\t{{.Status}}'
echo
echo "Done: https://$DOMAIN   Admin: https://$DOMAIN/admin"
