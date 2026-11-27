# Test checklist

Run through this on the live server before launch and after large updates. Use a phone as well as a computer.

## Public pages
- [ ] Home: hero, film strip, releases, platforms, videos, stats, artists, call to action, services, news, footer
- [ ] Releases: type tabs, language, genre and year filters, search, clear filters, next page
- [ ] A release: cover, artists, tracklist, credits, player, streaming links, related releases
- [ ] Artists, and one artist page
- [ ] Videos: category filter, lightbox opens, Escape closes it
- [ ] Services, About, News, one post
- [ ] Submit a track, Contact, Privacy, Terms
- [ ] Search finds a release, an artist, a video and a post
- [ ] A made-up address shows the 404 page
- [ ] Tamil text reads correctly on a phone
- [ ] WhatsApp button opens a chat (after adding the number)
- [ ] Map shows (after adding it)

## Mobile and accessibility
- [ ] At 375px wide nothing scrolls sideways
- [ ] The menu opens, closes and moves to the right page
- [ ] Whole site works with Tab, Enter and Escape; focus is always visible
- [ ] With "reduce motion" on, nothing moves by itself
- [ ] Lighthouse is 90 or more in all four categories, in an incognito window on the live address, with the search-engine block off

## Admin: for each content type, create, edit, publish, unpublish, delete
- [ ] Releases (with tracks and artists)  - [ ] Tracks  - [ ] Artists  - [ ] Streaming platforms
- [ ] Videos  - [ ] Video categories
- [ ] Services  - [ ] Team  - [ ] Milestones  - [ ] Testimonials  - [ ] Partners  - [ ] Stats
- [ ] News posts  - [ ] Pages (including a new one)

## Admin: everything else
- [ ] A published change appears at once on the public site
- [ ] A draft is hidden; Preview shows it; Exit preview hides it again
- [ ] Homepage: drag to reorder, hide, show, edit, add, delete
- [ ] Media: upload, crop, description required, files over 10 MB refused, image in use cannot be deleted
- [ ] Settings: logo, colours, contact, social, menus, footer, wording
- [ ] Maintenance mode hides the site from visitors; turn it off again
- [ ] Users: invite an editor; the editor cannot open Inbox, Settings, Users or Audit log
- [ ] Switch a user off: they are signed out at once
- [ ] Password reset works; a used link cannot be used twice
- [ ] Six wrong passwords lock sign-in for 15 minutes
- [ ] Audit log shows who changed what
- [ ] The panel is usable on a phone

## Forms
- [ ] Empty form shows errors under the fields
- [ ] Contact entry appears in Inbox **and** in the Sheet tab *Contact Leads* with an IST time
- [ ] Track entry appears in Inbox **and** in *Artist Submissions*
- [ ] Newsletter sign-up appears in Inbox **and** in *Newsletter*
- [ ] With a wrong `GOOGLE_SHEET_SECRET`, the visitor still sees success and the entry is marked *Not in Sheet*; fix it and press Re-sync
- [ ] The sixth message within an hour is refused politely
- [ ] CSV export opens in Excel with Tamil intact
- [ ] Email alert arrives (if Resend is set up)
- [ ] Turnstile appears (if set up)

## Server
- [ ] `https://example.com` has a valid certificate
- [ ] `http://` and `www.` both lead to `https://example.com`
- [ ] Running `scripts/vps-deploy.sh` a second time keeps all content
- [ ] `/api/health` says ok
- [ ] From another computer, port 5432 is closed
- [ ] Server restart: everything comes back by itself
- [ ] A backup creates a database file (and an image archive when images changed)
- [ ] A restore has been practised once
- [ ] <https://securityheaders.com> and <https://www.ssllabs.com/ssltest/> look good
- [ ] Sharing a release link in WhatsApp shows its cover

## Already verified during development (25 November 2026)

On a local machine, in a real browser, against a separate test database. Google and Resend were replaced by local stand-ins running the real Apps Script code; Turnstile used Cloudflare's official test keys.

- 416 end-to-end checks, run through Traefik and Caddy as on the Dokploy server, including Sheet rows updating and deletions being marked: sign-in and passwords, all 14 content types, media, homepage builder, all 10 settings screens, the three forms, inbox, users and roles, audit log, phone layout, deleting
- 7 Turnstile checks: pass, fail and missing
- 12 unit tests

Still to check on the live server: a real Google Sheet, real Resend email, real Turnstile keys, Let's Encrypt.
