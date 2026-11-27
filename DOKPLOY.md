# Deploy with Dokploy (Caddy on port 8080)

For servers that already run [Dokploy](https://dokploy.com). Other apps on the server keep running.

How a visit travels: **visitor > Dokploy's Traefik (HTTPS, ports 80 and 443) > Caddy (port 8080) > the app**. Caddy serves uploaded images itself and compresses pages. The database is reachable only by these containers.

## Made for a server with little disk space

| | Disk used |
|---|---|
| App image (built by GitHub, the server only downloads about 80 MB) | about 250 MB |
| Caddy image | about 50 MB |
| PostgreSQL 16 | nothing extra: the same image Dokploy itself already runs |
| Database, images, backups, logs | about 70 MB, with limits |
| **Total** | **about 370 MB** |

Nothing is built on the server. Logs are capped at 10 MB per container. The resized-image cache lives in memory (128 MB). Backups keep 7 daily database copies and only the last 2 image archives.

Before deploying, check that the server has at least **450 MB free**, and switch on Dokploy's automatic Docker cleanup: **Settings > Server > Docker Cleanup** (wording varies by version). Old images are the usual reason a disk fills up.

## 1. Let the server download the app image

Each push to `main` makes GitHub build the image `ghcr.io/aiwithsalman33/paperbarkmedia`. It is already public, so there is nothing to do. If you ever make the repository private, the image becomes private too. Then either:

- open your GitHub profile, **Packages > paperbarkmedia > Package settings**, and under **Danger Zone** choose **Change visibility > Public** (the image holds no passwords),

- or, keeping it private, in Dokploy add a registry under **Settings > Registry** with a GitHub token that can read packages.

## 2. Create the service

In your Dokploy project choose **Create Service > Compose**. Name it `paper-bark-media`.

## 3. Connect the code

In **General**:

| Setting | Value |
|---|---|
| Provider | **GitHub**, or **Git** with `https://github.com/aiwithsalman33/paperbarkmedia.git` |
| Branch | `main` |
| Compose Path | `./docker-compose.dokploy.yml` |

Press **Save**. Dokploy only uses the repository for the compose and Caddy files; it does not build anything.

## 4. Add the settings

**Environment** tab: paste the whole content of `.env.production` (on your computer, never in git) and press **Save**.

## 5. Add the domain

**Domains** tab, then **Add Domain**:

| Setting | Value |
|---|---|
| Service Name | `caddy` |
| Host | `coworkai.axxeler.in` |
| Path | `/` |
| Container Port | **`8080`** |
| HTTPS | On |
| Certificate | Let's Encrypt |

A domain can belong to only one Dokploy service. If `coworkai.axxeler.in` is listed under another one, remove it there first.

Port 8080 is inside the app's own network, so it does not clash with anything else on the server using port 8080.

## 6. Deploy

Press **Deploy** and watch **Deployments**. When the `app` container is healthy it has created the tables, the admin account and the starting content by itself.

- Site: `https://coworkai.axxeler.in`
- Admin: `https://coworkai.axxeler.in/admin`, with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env.production`

Then, optionally, delete the `ADMIN_PASSWORD` line in **Environment** and save. It is only used the first time.

## 7. Updates

Push to `main`. GitHub checks the code and builds a new image, which takes about 5 minutes. Then press **Deploy** in Dokploy, or let GitHub do it:

1. In Dokploy create an API key (**Settings > Profile > API/CLI**). The compose ID is in the address bar when the service is open.
2. In GitHub, **Settings > Secrets and variables > Actions**, add `DOKPLOY_URL` (for example `http://168.231.102.232:3000`), `DOKPLOY_API_KEY` and `DOKPLOY_COMPOSE_ID`.

Leave Dokploy's own **Auto Deploy** off: it would redeploy before GitHub has finished building the new image.

## Google Sheets

Every contact message, track submission and newsletter sign-up goes to the Sheet, and status, notes and deletions made in **Admin > Inbox** update the same row. Set it up with [google-apps-script/SETUP.md](google-apps-script/SETUP.md). The secret is already in `.env.production` as `GOOGLE_SHEET_SECRET`. Paste the Web App address into `GOOGLE_SHEET_WEBHOOK_URL` in **Environment**, then press **Deploy**.

## Backups

Daily at 2:00 AM IST, in the service's `files/backups` folder (next to its `code` folder, usually under `/etc/dokploy/compose/`). Copy them off the server now and then. To back up immediately, open a terminal in the `backup` container and run `sh /usr/local/bin/backup.sh`.

## If something goes wrong

| Problem | Fix |
|---|---|
| `pull access denied` or `unauthorized` for the app image | Step 1: the package is still private |
| `no space left on device` | Free space (Dokploy's Docker cleanup, or `docker system prune -a` from a terminal; this removes unused images only) |
| `404 page not found` on the domain | Step 5: service must be `caddy`, port `8080`. Redeploy after changing it |
| `502 Bad Gateway` for a minute after deploy | The app is still starting; wait until it is healthy |
| Certificate error | DNS must point to the server before adding the domain |
| Cannot stay signed in | `NEXTAUTH_URL` must be exactly `https://coworkai.axxeler.in` |
