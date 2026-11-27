# Paper Bark Media

Website and admin panel for Paper Bark Media. All content lives in a plain PostgreSQL 16 database running in Docker, and is edited at `/admin`. No cloud storage is used.

**Stack:** Next.js 16, TypeScript, Tailwind CSS 4, Prisma 7, PostgreSQL 16, Auth.js 5, Docker, Nginx.

- Putting it live on the VPS: [DEPLOY.md](DEPLOY.md)
- Connecting Google Sheets: [google-apps-script/SETUP.md](google-apps-script/SETUP.md)
- Checking everything works: [TEST-CHECKLIST.md](TEST-CHECKLIST.md)

## Run it on your computer

You need Node 22 or newer (24 recommended) and Docker Desktop.

```bash
cp .env.example .env
```

In `.env`, set `AUTH_SECRET` (run `openssl rand -hex 32`), `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12 characters or more). Then:

```bash
npm install
docker compose -f docker-compose.dev.yml up -d
npm run setup     # creates tables, the first admin and sample content
npm run dev
```

Open <http://localhost:3000> and <http://localhost:3000/admin>.

To run Next.js in Docker too: `docker compose -f docker-compose.dev.yml --profile app up`.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run typecheck`, `npm test` | Type check, unit tests |
| `npm run db:migrate` | Create a migration after editing `prisma/schema.prisma` |
| `npm run db:seed` | Seed again; existing content is left alone |
| `npm run db:studio` | Browse the database |
| `npm run admin:reset` | Reset the admin password from `.env` |

## The first admin

In Docker it is created automatically on first start from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, only when there are no users yet. Sign in, then change the password in **My account**. Locked out? Set a new `ADMIN_PASSWORD` in `.env` and run `npm run admin:reset`.

## Project structure

```
prisma/              Database schema, migrations, seed script, sample images
src/app/(site)/      Public pages
src/app/admin/       Admin panel: (auth) sign-in screens, (panel) everything else
src/app/api/         Forms, uploads, CSV export, health check
src/components/      site/ public, admin/ panel, ui/ shared controls (shadcn style)
src/lib/             Business logic
  resources.ts       Every content type: its fields, list columns and filters
  home-sections.ts   Every homepage block and its fields
  settings.ts        Every settings screen
  fields.ts          Field types and validation, used in the browser and on the server
  data.ts            All reads for the public site, with caching
  actions/           All admin writes; each one checks the user again
  storage.ts         Saves and reads uploaded image files
brand/               Logo as real SVG: horizontal, stacked, mark, white, dark
caddy/               Caddy: serves images, passes the rest to the app
docker/              Start-up and backup scripts
scripts/             vps-deploy.sh (install or update on the server), migrate.mjs, reset-admin.mjs
docker-compose.yml   Production: app, PostgreSQL, Caddy and backups, with the domain routing built in
google-apps-script/  Sheet script and setup guide
```

**Adding a field** means one line in `resources.ts`, one in `schema.prisma`, and `npm run db:migrate`. The form, validation and saving follow automatically.

**How changes go live:** public reads are cached under one tag. Every admin save clears it, so the next visitor sees the change. No rebuild.

**Sign-in:** Auth.js does not support database sessions with passwords, so the cookie is a signed token pointing to a `Session` row that is checked on every request. Deleting the row, or switching a user off, ends access at once.

## Staff guide

Sign in at `/admin`. **Editors** manage content. **Admins** also manage Inbox, Settings, Users and the Audit log.

### Everyday editing
- **Save draft** keeps something private. **Publish** makes it live at once.
- **Preview** opens the page with drafts visible to you only. Save first, then preview. **Exit preview** is in the bar at the top.
- To hide something, set **Status** to Draft. Delete only what you will never need.
- **Web address** is the end of the link. Avoid changing it after sharing.
- **Search and sharing (SEO)** sets the Google title, description and sharing image.

### Homepage
Drag sections by the dots to reorder. The switch shows or hides. Open a section to edit its text, image and buttons. Empty sections hide themselves.

### Media library
Upload JPG, PNG, WebP, AVIF or GIF up to 10 MB. Drag on the picture to crop. A short description is required: it is read aloud to people who cannot see the image. Images in use cannot be deleted.

### Music
- **Releases:** title, cover, artists, tracklist, credits, player link and streaming links. Turn on **Feature this release** and add a **Wide banner** (2400 pixels or wider) to put it in the homepage slideshow. Up to four appear.
- **Tracks:** search across all releases.
- **Artists:** profile, photo and social links. Their releases and videos appear automatically.
- **Streaming platforms:** what appears on the homepage and in each release form.

### Video
Paste a YouTube link. **Show on homepage** features it. **Video categories** group the Videos page.

### Company
Services, Team, Milestones (About page timeline), Testimonials, Partners and Stats.

### Writing
- **News posts:** articles with a cover image.
- **Pages:** headings, text and cards for every page. Add a new page here and it appears at its web address; link to it from Settings, Menus.

### Inbox (admins)
Contact messages, track submissions and newsletter sign-ups. Mark as Read or Replied, add notes, search, export CSV. A red *Not in Sheet* label means it has not reached Google yet: it is safe here and retried every 10 minutes, or press **Re-sync**.

### Settings (admins)
General (name, logo, notice bar, maintenance mode), Brand colours, Contact details, Social links, Menus, Footer, Forms, SEO, Analytics, and Wording, where every button and label on the site can be changed.

### Users (admins)
Invite by name, email and role. Without email set up, you get a link to send yourself. The switch blocks someone immediately.

## Before launch

1. Delete or replace sample releases, artists, videos, stats and posts.
2. Clear the **notice bar** in Settings, General.
3. Turn off **Hide the whole site from search engines** in Settings, SEO.
4. Have the Privacy and Terms pages checked by a lawyer.
5. Check the logo with your designer. `brand/` holds vector SVGs redrawn from the poster, because the supplied .SVG was a PNG with a new extension.
   Replace every sample photograph too: sources are in `prisma/seed-assets/CREDITS.md`.
6. Set up Turnstile (free) and, for password emails, Resend.

## Optional services

Nothing paid is switched on. Turnstile is free. Resend has a free tier with limits: check its current pricing. Without Resend the site works fully, but password reset and invitations use links that an admin copies.
