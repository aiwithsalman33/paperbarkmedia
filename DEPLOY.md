`# Deploy to the VPS
`
`The site runs on your VPS with Docker, at your own domain, with HTTPS. One script does everything: download, start, database setup, first admin and domain routing.
`
`How a visit travels: **visitor > Traefik (HTTPS, ports 80 and 443) > Caddy (port 8080) > the app > PostgreSQL**.
`
`Traefik is the one Dokploy installed on the server. The site tells it about the domain by itself, so **nothing needs to be set up in the Dokploy panel**. Other apps on the server keep running.
`
`## Before you start
`
| Need | Check |
|---|---|
| The domain points to the server | DNS **A record** for `coworkai.axxeler.in` is the server's IP, `168.231.102.232` |
| The domain is free in Dokploy | In the Dokploy panel, no service lists `coworkai.axxeler.in` under **Domains**. If one does, remove it there, or Traefik will send visitors to that service instead |
| About 450 MB of free disk | The app needs about 370 MB in total |
| Your settings file | `.env.production` on your computer, never in git |
`
`### Disk space
`
| | Disk used |
|---|---|
| App image (built by GitHub, the server downloads about 80 MB) | about 250 MB |
| Caddy image | about 50 MB |
| PostgreSQL 16 | nothing extra: the same image Dokploy already runs |
| Database, images, backups, logs | about 70 MB, all with limits |
`
`Nothing is built on the server. Logs are capped at 10 MB per container, the image cache is kept in memory (128 MB), and backups keep 7 daily database copies and the last 2 image archives.
`
`## Deploy
`
`On your computer, in PowerShell, from the `paper-bark-media` folder. Replace `root` with your server user if it is different.
`
````powershell
`scp .env.production root@168.231.102.232:/root/paperbark.env
`ssh root@168.231.102.232 "curl -fsSL https://raw.githubusercontent.com/aiwithsalman33/paperbarkmedia/main/scripts/vps-deploy.sh | bash"
````
`
`The script then:
`1. checks Docker, Traefik's network and free disk space
`2. puts the code in `/opt/paperbark` and your settings in `/opt/paperbark/.env` (readable by root only)
`3. downloads the app and starts it, creating the tables, the admin account and the starting content on the first start
`4. checks that `https://coworkai.axxeler.in` answers through Traefik
`
`It takes about two minutes. Then:
`
`- Site: `https://coworkai.axxeler.in`
`- Admin: `https://coworkai.axxeler.in/admin`, with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env.production`
`
`The HTTPS certificate is issued by Traefik through Let's Encrypt and renews by itself.
`
`### Or from the Dokploy panel
`
`The same Docker setup also runs as a Compose service in Dokploy. Use one way or the other, not both.
`
`1. **General**: repository `aiwithsalman33/paperbarkmedia`, branch `main`, **Compose Path `./docker-compose.yml`**. Save.
`2. **Environment**: paste all of `.env.production`. Save.
`3. **Domains**: leave **empty**. The domain is already in `docker-compose.yml`; adding it here too makes two routes compete.
`4. **Deploy**.
`
`Backups then land in the service's `files/backups` folder, under `/etc/dokploy/compose/`.
`
`## Update to a new version
`
`Push to `main`. GitHub checks the code and builds a new image (about 5 minutes). Then:
`
````powershell
`ssh root@168.231.102.232 "bash /opt/paperbark/scripts/vps-deploy.sh"
````
`
`Content, images and backups are kept. Table changes run on start.
`
`### Automatic updates (optional)
`
`GitHub can run the script for you after each successful build. On the server create a key for GitHub:
`
````bash
`ssh-keygen -t ed25519 -f ~/.ssh/github_deploy -N ""
`cat ~/.ssh/github_deploy.pub >> ~/.ssh/authorized_keys
`cat ~/.ssh/github_deploy
````
`
`Then in GitHub, **Settings > Secrets and variables > Actions**, add:
`
| Secret | Value |
|---|---|
| `VPS_HOST` | `168.231.102.232` |
| `VPS_USER` | `root` |
| `VPS_SSH_KEY` | the private key printed above |
`
`## Everyday commands
`
`On the server, in `/opt/paperbark`. First run `C="docker compose -p paperbark -f docker-compose.yml"`.
`
| Task | Command |
|---|---|
| Status | `$C ps` |
| App log | `$C logs --tail 100 app` |
| Restart | `$C restart` |
| Back up now | `$C exec backup sh /usr/local/bin/backup.sh` |
| Database shell | `$C exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'` |
| Free disk | `df -h /var/lib/docker` |
`
`## Backups
`
`Every day at 2:00 AM IST into `/opt/files/backups`. Copy them to your computer now and then, because a backup on the same server is lost with the server:
`
````powershell
`scp -r root@168.231.102.232:/opt/files/backups ./paperbark-backups
````
`
`Restore the database (this replaces all current data):
`
````bash
`cd /opt/paperbark
`C="docker compose -p paperbark -f docker-compose.yml"
`$C stop app
`$C exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner' < ../files/backups/db_YYYY-MM-DD_HHMM.dump
`$C start app
````
`
`## Google Sheets
`
`Every contact message, track submission and newsletter sign-up goes to the Sheet. Status, notes and deletions made in **Admin > Inbox** update the same row. Follow [google-apps-script/SETUP.md](google-apps-script/SETUP.md). The secret is already in `.env.production` as `GOOGLE_SHEET_SECRET`. Afterwards set `GOOGLE_SHEET_WEBHOOK_URL` in `/opt/paperbark/.env` on the server (and in your local `.env.production`), then run the update command.
`
`## If something goes wrong
`
| What you see | Fix |
|---|---|
| Deploy says `container ... app ... is unhealthy` | Open the app container's log (Dokploy: **Logs**, container `app`; or `$C logs --tail 80 app`). The line marked **STOPPED**, **WARNING** or **[migrate]** says what to fix, for example a database password that changed or a full disk |
| `NO ADMIN ACCOUNT YET` in the log | `ADMIN_PASSWORD` needs 12 or more characters (`admin123` has 8). The site still runs; fix the setting and redeploy, and the admin is created |
| `404 page not found` (plain text) | Traefik has no route for the domain. Run the deploy script and read its last lines. If the domain is listed in any Dokploy **Domains** tab, remove it there and deploy again |
| `502 Bad Gateway` | The app is still starting, or stopped. Check the app log |
| Certificate warning | DNS must point to the server. Wait a few minutes after a DNS change, then reload |
| Script stops at disk space | `docker image prune -a` removes unused images. Dokploy's Docker cleanup does the same automatically |
| Script stops at `dokploy-network` | This setup needs the Traefik that Dokploy installs |
| Cannot stay signed in | `NEXTAUTH_URL` in the settings must be exactly `https://coworkai.axxeler.in` |
| Sign-in says the email and password do not match | In the settings (Dokploy: **Environment**) set `ADMIN_PASSWORD` to the long one from `.env.production` and add a line `ADMIN_RESET_PASSWORD=true`. Save and **Deploy**. The app log then says *admin@paper.com can now sign in*. Remove the extra line afterwards |
