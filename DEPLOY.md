# Deploy to a VPS

If your server runs Dokploy, follow [DOKPLOY.md](DOKPLOY.md) instead: this guide installs its own web server on ports 80 and 443.

For Ubuntu 22.04 or 24.04 with at least 2 vCPU, 4 GB RAM and 50 GB SSD (Hostinger, DigitalOcean, AWS Lightsail). Replace `example.com`, `YOUR_SERVER_IP` and `deploy` with your own values.

## 1. Secure the server

From your computer, sign in as root and create a user:

```bash
ssh root@YOUR_SERVER_IP
adduser deploy
usermod -aG sudo deploy
exit
```

Add your SSH key (create one with `ssh-keygen -t ed25519` if needed), then check that it works:

```bash
ssh-copy-id deploy@YOUR_SERVER_IP
ssh deploy@YOUR_SERVER_IP
```

**Keep this session open** until step 1 is finished, so a mistake cannot lock you out. Turn off password and root sign-in:

```bash
sudo tee /etc/ssh/sshd_config.d/00-hardening.conf <<'EOF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
EOF
sudo sshd -t && sudo systemctl restart ssh
```

Open a **second** terminal and confirm `ssh deploy@YOUR_SERVER_IP` still works. Then the firewall, fail2ban and automatic updates:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y ufw fail2ban unattended-upgrades git
sudo ufw allow 22/tcp && sudo ufw allow 80/tcp && sudo ufw allow 443/tcp
sudo ufw --force enable
sudo systemctl enable --now fail2ban
sudo dpkg-reconfigure -f noninteractive unattended-upgrades
```

## 2. Install Docker

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker deploy
exit
```

Sign in again, then check: `docker compose version`

Docker publishes ports past UFW. That is fine here: only Nginx (80 and 443) publishes any. The database has no public port.

## 3. Point the domain

At your domain registrar add two **A records** to `YOUR_SERVER_IP`: `@` and `www`. Check with `dig +short example.com` before step 5.

## 4. Get the code and start

```bash
git clone YOUR_REPO_URL ~/paper-bark-media
cd ~/paper-bark-media
cp .env.example .env
chmod 600 .env
nano .env
```

| Setting | Value |
|---|---|
| `DOMAIN` | `example.com` (no https, no www) |
| `NEXTAUTH_URL` | `https://example.com` |
| `POSTGRES_PASSWORD` | `openssl rand -hex 24` |
| `AUTH_SECRET` | `openssl rand -hex 32` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Your first sign-in, 12 characters or more |
| `SEED_SAMPLE_CONTENT` | `false` for a clean start |

`DATABASE_URL` in `.env` is ignored here: Compose builds it from the `POSTGRES_*` values, pointing at the PostgreSQL container.

```bash
docker compose up -d --build
docker compose ps
```

All services should be running. Until step 5 browsers warn about a temporary certificate.

## 5. SSL certificate

```bash
docker compose run --rm --entrypoint certbot certbot certonly \
  --webroot -w /var/www/certbot -d example.com -d www.example.com \
  --email you@example.com --agree-tos --no-eff-email
docker compose restart nginx
```

Check renewal:

```bash
docker compose run --rm --entrypoint certbot certbot renew --dry-run
```

The `certbot` service renews automatically, and Nginx picks up new certificates every 6 hours.

## 6. Sign in

The first start creates the tables, the first admin and the starting content by itself. Open `https://example.com/admin`, sign in, and change the password in **My account**. Then remove `ADMIN_PASSWORD` from `.env`.

Connect Google Sheets with [google-apps-script/SETUP.md](google-apps-script/SETUP.md).

## 7. Updates

```bash
cd ~/paper-bark-media
git pull
docker compose build
docker compose up -d
docker image prune -f
```

Building first keeps the old version running, so the switch takes only a few seconds. Migrations run automatically at start. Make a backup before large updates.

## 8. Backup and restore

Backups run every day at 2:00 AM IST into `./backups`, keeping 14 days of the database and uploaded images.

```bash
docker compose exec backup backup.sh      # back up now
ls -lh backups
```

These files are on the server itself, so also copy them to another computer regularly. From your computer:

```bash
scp -r deploy@YOUR_SERVER_IP:~/paper-bark-media/backups ./paper-bark-backups
```

**Restore the database.** This replaces all current data, so take a fresh backup first.

```bash
docker compose exec backup backup.sh
docker compose stop app
docker compose exec backup sh -c 'PGPASSWORD="$POSTGRES_PASSWORD" pg_restore -h db -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner /backups/db_YYYY-MM-DD_HHMM.dump'
docker compose start app
```

**Restore images:**

```bash
docker run --rm -v paperbark_uploads:/uploads -v "$PWD/backups:/backups:ro" alpine \
  sh -c 'tar -xzf /backups/uploads_YYYY-MM-DD_HHMM.tar.gz -C /uploads && chown -R 1001:1001 /uploads'
```

Practise a restore once before launch.

**Look inside the database** (PostgreSQL has no public port, for safety):

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

## 9. Monitoring

```bash
docker compose ps
docker compose logs -f --tail=100 app
docker compose logs --tail=50 nginx backup
curl https://example.com/api/health      # {"status":"ok"}
df -h
```

Optional uptime alerts with Uptime Kuma, reachable only through an SSH tunnel:

```bash
docker run -d --restart=always -p 127.0.0.1:3001:3001 -v uptime-kuma:/app/data --name uptime-kuma louislam/uptime-kuma:1
# on your computer:
ssh -L 3001:localhost:3001 deploy@YOUR_SERVER_IP
```

Open <http://localhost:3001> and watch `https://example.com/api/health`.

## 10. Automatic deploys from GitHub

`.github/workflows/deploy.yml` checks the code, then redeploys on every push to `main`.

1. On the server make a key for this job only:
   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/github_deploy -N ""
   cat ~/.ssh/github_deploy.pub >> ~/.ssh/authorized_keys
   cat ~/.ssh/github_deploy
   ```
2. On your computer run `ssh-keyscan YOUR_SERVER_IP` and copy the output.
3. In GitHub, **Settings > Secrets and variables > Actions**, add:

| Secret | Value |
|---|---|
| `VPS_HOST` | The server address, exactly as used in `ssh-keyscan` |
| `VPS_USER` | `deploy` |
| `VPS_SSH_KEY` | The private key from step 1 |
| `VPS_KNOWN_HOSTS` | The output from step 2 |

4. On the same page open the **Variables** tab and add `DEPLOY_ENABLED` with the value `true`. Until then pushes are checked but not deployed.

For a private repository the server also needs read access: add a deploy key in the repository settings.

## Troubleshooting

| Problem | Try |
|---|---|
| 502 from Nginx | `docker compose logs app`; the database may still be starting |
| Certificate request fails | DNS not ready, or port 80 blocked by the provider's own firewall |
| Cannot stay signed in | `NEXTAUTH_URL` must be exactly the https address visitors use |
| Locked out | Set a new `ADMIN_PASSWORD` in `.env`, `docker compose up -d app`, then `docker compose exec app node scripts/reset-admin.mjs` |
| Upload refused | JPG, PNG, WebP, AVIF or GIF, up to 10 MB |
