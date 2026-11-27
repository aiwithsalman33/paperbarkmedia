# Deploy with Dokploy

For servers that already run [Dokploy](https://dokploy.com). Dokploy's Traefik handles the domain and HTTPS, and other apps on the server keep running. This takes about 15 minutes, most of it waiting for the first build.

You need: access to the Dokploy panel, the domain's DNS pointing at the server, and the settings file `.env.production` (kept on your computer, never in git).

## 1. Create the service

1. In Dokploy open your project, or create one, for example **Paper Bark Media**.
2. Choose **Create Service > Compose**. Name it `paper-bark-media` and press **Create**.

## 2. Connect the code

In the service's **General** tab:

| Setting | Value |
|---|---|
| Provider | **GitHub** (connect your GitHub account once), or **Git** with the repository URL |
| Repository | `aiwithsalman33/paperbarkmedia` |
| Branch | `main` |
| Compose Path | `./docker-compose.dokploy.yml` |

Press **Save**.

## 3. Add the settings

Open the **Environment** tab, paste the whole content of `.env.production` and press **Save**.

The file holds the first admin's email and password. Keep it private. Once you have signed in, you may delete the `ADMIN_PASSWORD` line in Dokploy and save: it is only used the first time.

## 4. Add the domain

Open the **Domains** tab and press **Add Domain**:

| Setting | Value |
|---|---|
| Service Name | `app` |
| Host | `coworkai.axxeler.in` |
| Path | `/` |
| Container Port | `3000` |
| HTTPS | On |
| Certificate | Let's Encrypt |

Press **Create**. Each domain can belong to only one service: if `coworkai.axxeler.in` is already listed under another Dokploy service, remove it there first.

## 5. Deploy

Press **Deploy** and open **Deployments** to follow the log. The first build takes several minutes. When the `app` container is healthy:

- It has created the tables, the admin account and the starting content.
- `https://coworkai.axxeler.in` shows the site.
- `https://coworkai.axxeler.in/admin` lets you sign in with the email and password from `.env.production`.

## 6. Turn on automatic deploys (optional)

In **General**, switch on **Auto Deploy**. With the GitHub provider it works straight away. With the Git provider, copy the webhook URL from the deployment log into the repository's GitHub webhook settings. Each push to `main` then redeploys. The database, images and backups are kept.

## Backups

Every day at 2:00 AM IST the `backup` container saves the database and images. It keeps 14 days. On the server they are in the service's `files/backups` folder, next to its `code` folder, usually under `/etc/dokploy/compose/`.

Copy them to another computer now and then, because a backup on the same server does not survive losing the server.

To back up right now: **Docker** tab (or the server terminal) and run inside the `backup` container:

```bash
backup.sh
```

## Updating

Push to `main` (with Auto Deploy on), or press **Deploy**. Table changes run automatically on start. Your content is never replaced.

## If something goes wrong

| Problem | Fix |
|---|---|
| `404 page not found` on the domain | The domain is not attached yet, or points to another service. Check step 4, then redeploy |
| Certificate error | DNS must point to the server before step 4. Wait a few minutes after DNS changes |
| Build fails at `POSTGRES_PASSWORD` | Step 3 was not saved |
| Cannot stay signed in | `NEXTAUTH_URL` must be exactly `https://coworkai.axxeler.in` |
| Locked out | In the `app` container run `node scripts/reset-admin.mjs` after setting a new `ADMIN_PASSWORD` in Environment and redeploying |
