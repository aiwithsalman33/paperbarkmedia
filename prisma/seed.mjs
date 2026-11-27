// Creates the first admin, site settings, pages and homepage sections.
// With SEED_SAMPLE_CONTENT=true it also adds sample releases, artists and videos.
// Safe to run again: anything that already exists is left alone.
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pkg from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import sharp from 'sharp';

try {
  process.loadEnvFile('.env');
} catch {
  /* use real environment variables */
}

const db = new pkg.PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const here = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads');
// Runs on every start in Docker; a site that already has users is never changed.
if (process.argv.includes('--only-if-empty') && (await db.user.count())) {
  console.log('[seed] The database already has content: nothing to do.');
  await db.$disconnect();
  process.exit(0);
}
const sample = (process.env.SEED_SAMPLE_CONTENT ?? 'true') !== 'false';
const log = (...a) => console.log('[seed]', ...a);

// ---------- Admin ----------
const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? '';
if (!(await db.user.count())) {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || password.length < 12) {
    // The site still starts, so visitors are not affected. The admin is created on the next start once this is fixed.
    console.error('');
    console.error('[seed] ******************************************************************************');
    console.error('[seed] NO ADMIN ACCOUNT YET: ADMIN_EMAIL must be an email address and ADMIN_PASSWORD');
    console.error(`[seed] must have 12 or more characters (it has ${password.length}). Fix them in the settings, then redeploy.`);
    console.error('[seed] ******************************************************************************');
    console.error('');
    if (process.argv.includes('--only-if-empty')) process.exitCode = 0;
    else process.exit(1);
  } else {
    await db.user.create({ data: { email, name: 'Admin', role: 'ADMIN', passwordHash: await bcrypt.hash(password, 12) } });
    log('Created admin', email);
  }
}

// ---------- Media ----------
const mediaIds = {};
async function media(name, alt) {
  const url = `/uploads/sample/${name}.webp`;
  const found = await db.media.findUnique({ where: { url } });
  if (found) return (mediaIds[name] = found.id);
  const src = path.join(here, 'seed-assets', `${name}.webp`);
  const dest = path.join(uploadDir, 'sample', `${name}.webp`);
  await mkdir(path.dirname(dest), { recursive: true });
  await copyFile(src, dest);
  const buf = await readFile(src);
  const m = await sharp(buf).metadata();
  const row = await db.media.create({ data: { url, filename: `${name}.webp`, alt, width: m.width, height: m.height, size: buf.length, mime: 'image/webp' } });
  return (mediaIds[name] = row.id);
}
await media('logo', 'Paper Bark Media logo');
await media('icon', 'Paper Bark Media symbol: a film strip folded into the letter P');
await media('share', 'Paper Bark Media logo over a concert crowd');
await media('hero-crowd', 'A concert crowd in front of a brightly lit stage');
await media('cta-studio', 'A dim recording studio with a microphone and drum kit');
await media('page-releases', 'Confetti falling over a concert crowd');
await media('page-artists', 'A band on stage seen from behind the drummer');
await media('page-videos', 'A film projector throwing a beam of light');
await media('page-services', 'A recording studio with a mixing desk and guitars');
await media('page-news', 'A concert crowd against orange stage light');
await media('page-about', 'Guitars and a keyboard in a sunlit room');
await media('page-submit', 'A dim recording studio with a microphone and drum kit');
await media('page-contact', 'A studio microphone against a dark wall');

// ---------- Settings ----------
const setting = (key, value) => db.siteSetting.upsert({ where: { key }, create: { key, value }, update: {} });
await setting('general', {
  siteName: 'Paper Bark Media', tagline: 'South Indian record label and production company', logoId: mediaIds.logo, faviconId: mediaIds.icon,
  notice: sample ? 'Preview site: releases, artists and figures shown here are samples.' : null,
  maintenance: false, maintenanceTitle: 'Back soon', maintenanceText: 'We are making a few changes. Please check back shortly.',
});
await setting('brand', { accent: '#F59A23', ink: '#05070D', surface: '#10131C', raised: '#181C27', paper: '#F6EADC', muted: '#B9AE9F' });
await setting('contact', {});
await setting('social', { links: [] });
await setting('navigation', {
  items: [
    { label: 'Releases', href: '/releases', place: 'both' }, { label: 'Artists', href: '/artists', place: 'both' }, { label: 'Videos', href: '/videos', place: 'both' },
    { label: 'What we do', href: '/services', place: 'both' }, { label: 'News', href: '/news', place: 'both' }, { label: 'About', href: '/about', place: 'both' }, { label: 'Contact', href: '/contact', place: 'both' },
    { label: 'Submit a track', href: '/submit', place: 'button' }, { label: 'Privacy', href: '/privacy', place: 'legal' }, { label: 'Terms', href: '/terms', place: 'legal' },
  ],
});
await setting('footer', { text: 'A South Indian record label and production company.', copyright: '© {year} Paper Bark Media. All rights reserved.', newsletter: true });
await setting('forms', {
  enquiryTypes: ['Music licensing', 'Distribution', 'Artist collaboration', 'Video production', 'Other'],
  genres: ['Film', 'Melody', 'Folk', 'Hip hop', 'Pop', 'Rock', 'Electronic', 'Classical', 'Devotional', 'Other'],
  languages: ['Tamil', 'Telugu', 'Malayalam', 'Kannada', 'English', 'Other'],
  contactConsent: 'I agree that Paper Bark Media may store these details and contact me about my enquiry.',
  contactSuccess: 'Thank you. Your message has reached us.',
  trackConsent: 'This is my own work or I have the rights to it, and I agree that Paper Bark Media may store these details and contact me about it.',
  trackSuccess: 'Thank you. Your track has reached us.',
  newsletterConsent: 'Email me about new releases. I can unsubscribe at any time.',
});
await setting('seo', { description: 'Paper Bark Media is a South Indian record label and production company for film soundtracks, independent artists, devotional music and video.', ogImageId: mediaIds.share, noindex: sample });
await setting('analytics', {});

// ---------- Pages ----------
const page = (slug, d) => db.page.upsert({ where: { slug }, update: {}, create: { slug, system: true, status: 'PUBLISHED', ...d } });
await page('home', { title: 'Home', sortOrder: 0, metaDescription: 'Film soundtracks, independent artists and devotional music from the South. Listen, license or submit your track.' });
await page('releases', { heroId: mediaIds['page-releases'], title: 'Releases', titleTa: 'வெளியீடுகள்', sortOrder: 1, intro: 'Soundtracks, singles and albums across the languages of the South.' });
await page('artists', { heroId: mediaIds['page-artists'], title: 'Artists', titleTa: 'கலைஞர்கள்', sortOrder: 2, intro: 'The voices, writers and composers on our label.' });
await page('videos', { heroId: mediaIds['page-videos'], title: 'Videos', sortOrder: 3, intro: 'Music videos, lyric films and sessions.' });
await page('services', { heroId: mediaIds['page-services'], title: 'What we do', sortOrder: 4, intro: 'Recording, film, publishing and marketing under one roof.' });
await page('news', { heroId: mediaIds['page-news'], title: 'News', sortOrder: 5, intro: 'Releases, signings and notes from the studio.' });
await page('about', {
  title: 'About Paper Bark Media', sortOrder: 6, heroId: mediaIds['page-about'], intro: 'A record label and production company rooted in South India.',
  body: '<p>We release film soundtracks, independent artists and devotional recordings, and we produce the films and videos that carry them.</p><p>Replace this text with your own story in Admin, Pages, About.</p>',
  blocksTitle: 'What guides us',
  blocks: [{ title: 'Mission', text: 'Give South Indian music the craft, care and reach it deserves.' }, { title: 'Vision', text: 'A label where a village folk singer and a film composer are released with equal pride.' }, { title: 'Promise', text: 'Clear terms, proper credits and honest reporting for every artist.' }],
});
await page('submit', {
  heroId: mediaIds['page-submit'],
  title: 'Submit a track', titleTa: 'உங்கள் இசையை அனுப்புங்கள்', sortOrder: 7, intro: 'Send us one song you are proud of. Please read the guidelines first.', blocksTitle: 'How it works',
  blocks: [{ title: 'Send one link', text: 'A private SoundCloud, Google Drive or YouTube link. Please check that it opens without a login.' }, { title: 'We listen', text: 'Our team reviews your track and your note.' }, { title: 'We reply', text: 'If it is a fit, we contact you to talk through terms. Nothing is released without a signed agreement.' }],
  body: '<h2>Guidelines</h2><ul><li>Original work that you wrote, or have written permission to use</li><li>No uncleared samples or copied melodies</li><li>A finished recording or a clear demo</li><li>One track per submission</li><li>Any language of South India, or English</li></ul><h2>You keep your rights</h2><p>Sending a track does not transfer any rights to us.</p>',
});
await page('contact', { heroId: mediaIds['page-contact'], title: 'Contact', sortOrder: 8, intro: 'Licensing, distribution, collaboration or production: tell us what you need.' });
await page('privacy', { title: 'Privacy policy', sortOrder: 9, body: '<p><strong>Draft for legal review.</strong> Please have this checked before launch.</p><h2>What we collect</h2><p>When you use a form we store the details you enter, such as your name, email, phone number and message.</p><h2>Why we collect it</h2><p>To reply to you, review music you send, or email you news if you asked for it.</p><h2>Where it is kept</h2><p>In our own database and in a private Google Sheet used by our team. A scrambled form of your IP address is held for a short time to stop spam.</p><h2>Your choices</h2><p>Contact us to see, correct or delete your details.</p>' });
await page('terms', { title: 'Terms of use', sortOrder: 10, body: '<p><strong>Draft for legal review.</strong> Please have this checked before launch.</p><h2>Using this site</h2><p>The music, artwork, video and text on this site belong to Paper Bark Media or its partners. Please do not copy or reuse them without permission.</p><h2>Music you send us</h2><p>You keep your rights. By submitting a track you confirm that you are allowed to share it with us for review.</p>' });

// ---------- Homepage ----------
if (!(await db.homepageSection.count())) {
  const s = [
    ['HERO', { title: 'Music and film from the South', titleTa: 'தெற்கின் இசை, தெற்கின் திரை', text: 'Paper Bark Media is a record label and production company.', primaryLabel: 'Explore releases', primaryHref: '/releases', secondaryLabel: 'About us', secondaryHref: '/about', showRelease: true, imageId: mediaIds['hero-crowd'] }],
    ['RELEASES', { title: 'New releases', count: 10, primaryLabel: 'All releases', primaryHref: '/releases' }],
    ['STATS', { title: 'We find the voices, make the records and produce the films that carry them.', text: 'Soundtracks, independent artists and devotional music across Tamil, Telugu, Malayalam and beyond.' }],
    ['ARTISTS', { title: 'Artists', count: 8, primaryLabel: 'All artists', primaryHref: '/artists' }],
    ['VIDEOS', { title: 'Watch', count: 3, primaryLabel: 'All videos', primaryHref: '/videos' }],
    ['SERVICES', { title: 'What we do', count: 4, primaryLabel: 'More about our work', primaryHref: '/services' }],
    ['NEWS', { title: 'News', count: 3, primaryLabel: 'All news', primaryHref: '/news' }],
    ['CTA', { title: 'Submit your music', text: 'We are listening for original work from independent artists, in any language of the South.', primaryLabel: 'Send us a track', primaryHref: '/submit', imageId: mediaIds['cta-studio'] }],
    ['TESTIMONIALS', { title: 'What people say' }],
    ['PARTNERS', { title: 'Partners' }],
    ['PLATFORMS', { title: 'Listen on' }],
  ];
  for (const [i, [type, content]] of s.entries()) await db.homepageSection.create({ data: { type, sortOrder: i, visible: true, content } });
}

// ---------- Streaming platforms ----------
for (const [i, [key, name, color]] of [['spotify', 'Spotify', '#1DB954'], ['apple-music', 'Apple Music', '#FA243C'], ['jiosaavn', 'JioSaavn', '#2BC5B4'], ['youtube-music', 'YouTube Music', '#FF0000'], ['amazon-music', 'Amazon Music', '#25D1DA'], ['gaana', 'Gaana', '#E72C30']].entries()) {
  await db.streamingPlatform.upsert({ where: { key }, update: {}, create: { key, name, color, sortOrder: i } });
}

// ---------- Sample content ----------
if (sample && !(await db.release.count())) {
  const note = '<p>This is a sample entry that shows how a real one will look. Replace it in the admin panel.</p>';
  const artists = {};
  for (const [i, [n, name, nameTa, role, alt]] of [
    [1, 'Ilan Kathir', 'இளங்கதிர்', 'Composer', 'A pianist in profile, in black and white'], [2, 'Nila Devan', 'நிலா தேவன்', 'Singer', 'A singer raising one arm in coloured smoke'],
    [3, 'Yazhini Rao', 'யாழினி ராவ்', 'Singer and songwriter', 'A musician carrying a guitar on one shoulder under a pale sky'], [4, 'Kavin Oosai', 'கவின் ஓசை', 'Rapper', 'A rapper at a studio microphone'],
    [5, 'Mithran', 'மித்ரன்', 'Producer', 'A producer at a DJ desk in green light'], [6, 'Amudha Iyal', 'அமுதா இயல்', 'Violinist', 'Violinists playing in an orchestra'],
    [7, 'Aadhavan Veer', 'ஆதவன் வீர்', 'Guitarist', 'A guitarist on stage in blue light'], [8, 'Senthil Pari', 'செந்தில் பாரி', 'Folk singer', 'Hands playing an acoustic guitar'],
  ].entries()) {
    const photoId = await media(`artist-${n}`, `${alt} (sample photograph)`);
    artists[n] = (await db.artist.create({ data: { slug: name.toLowerCase().replace(/ /g, '-'), name, nameTa, role, photoId, status: 'PUBLISHED', featured: true, sortOrder: i, bio: note } })).id;
  }
  const R = [
    ['cover-rain', 'Mazhai Nilavu', 'மழை நிலவு', 'Original soundtrack', 'FILM', 'Tamil', 'Melody', '2026-11-06', [1, 2], 'Rain falling on a dark rooftop', 'banner-rain'],
    ['cover-oosai', 'Oosai', 'ஓசை', 'Single', 'INDEPENDENT', 'Tamil', 'Hip hop', '2026-10-23', [4, 5], 'A crowd in red stage light', 'banner-stage'],
    ['cover-lamp', 'Deepa Oli', 'தீப ஒளி', 'Devotional album', 'DEVOTIONAL', 'Tamil', 'Devotional', '2026-10-09', [6], 'Hands holding a lit oil lamp'],
    ['cover-night', 'Iravin Paadal', 'இரவின் பாடல்', 'Original soundtrack', 'FILM', 'Tamil', 'Electronic', '2026-09-18', [1, 3], 'A wet city street at night', 'banner-city'],
    ['cover-puzha', 'Puzhayoram', null, 'Single', 'INDEPENDENT', 'Malayalam', 'Folk', '2026-08-28', [3], 'A houseboat among palms on the backwaters'],
    ['cover-fire', 'Theeyin Oli', 'தீயின் ஒளி', 'Original soundtrack', 'FILM', 'Tamil', 'Rock', '2026-07-31', [1, 7], 'A concert stage in yellow light'],
    ['cover-vennela', 'Vennela Dhari', null, 'Original soundtrack', 'FILM', 'Telugu', 'Melody', '2026-06-12', [2], 'Rain clouds seen through glass'],
    ['cover-sea', 'Kadal Kural', 'கடல் குரல்', 'EP', 'INDEPENDENT', 'Tamil', 'Folk', '2026-04-17', [2, 8], 'A hand rising from a grey sea'],
    ['cover-paper', 'Paper Moon Sessions', null, 'Live EP', 'INDEPENDENT', 'English', 'Pop', '2025-12-05', [3, 8], 'Hands on an acoustic guitar'],
    ['cover-city', 'Nagara Sandham', 'நகர சந்தம்', 'Album', 'INDEPENDENT', 'Tamil', 'Hip hop', '2025-09-26', [4], 'A person lying behind a portable stereo'],
    ['cover-arul', 'Arul Isai', 'அருள் இசை', 'Devotional album', 'DEVOTIONAL', 'Tamil', 'Devotional', '2025-08-15', [6], 'A temple tower at sunset'],
    ['cover-hill', 'Malai Kaatru', 'மலைக் காற்று', 'Original soundtrack', 'FILM', 'Tamil', 'Melody', '2025-03-14', [1, 6], 'A photographer on a peak above the clouds'],
  ];
  const trackNames = [['Opening light', 'முதல் ஒளி'], ['The long road', 'நீண்ட பாதை'], ['Letters', 'கடிதங்கள்'], ['Evening theme', 'மாலை இசை'], ['Homecoming', 'வீடு திரும்பல்']];
  for (const [c, title, titleTa, subtitle, type, language, genre, date, who, alt, banner] of R) {
    const coverId = await media(c, `${alt} (sample cover)`);
    const n = subtitle === 'Single' ? 1 : 5;
    await db.release.create({
      data: {
        slug: title.toLowerCase().replace(/ /g, '-'), title, titleTa, subtitle, type, language, genre, coverId, featured: !!banner, bannerId: banner ? await media(banner, `${alt}, wide (sample photograph)`) : null, status: 'PUBLISHED', releaseDate: new Date(date), description: note,
        credits: [{ role: 'Music', name: 'Sample composer' }, { role: 'Lyrics', name: 'Sample lyricist' }, { role: 'Mixed and mastered by', name: 'Sample engineer' }],
        artists: { create: who.map((k, i) => ({ artistId: artists[k], sortOrder: i })) },
        tracks: { create: n === 1 ? [{ title, titleTa, duration: 214, sortOrder: 0 }] : trackNames.map(([t, ta], i) => ({ title: t, titleTa: titleTa ? ta : null, singers: 'Sample singer', duration: 182 + i * 23, sortOrder: i })) },
      },
    });
  }
  // Blender Foundation open films (Creative Commons), used only as stand-ins.
  const cats = {};
  for (const [i, [slug, name, description]] of [['music-videos', 'Music videos', 'Full songs on screen.'], ['trailers', 'Trailers', 'First looks.']].entries()) cats[slug] = (await db.videoCategory.create({ data: { slug, name, description, sortOrder: i } })).id;
  for (const [slug, title, youtubeId, cat, duration, date, thumb, alt] of [['iravin-paadal-video', 'Iravin Paadal (sample video)', 'eRsGyueVLvQ', 'music-videos', 888, '2026-10-20', 'video-1', 'A guitarist on stage in purple light'], ['on-set', 'On set (sample video)', 'aqz-KE-bpKQ', 'music-videos', 635, '2026-09-30', 'video-2', 'Vintage film projectors and reels'], ['theeyin-oli-trailer', 'Theeyin Oli trailer (sample video)', 'R6MlUcmOul8', 'trailers', 734, '2026-09-02', 'video-3', 'A projector beam in red light']])
    await db.video.create({ data: { slug, title, youtubeId, categoryId: cats[cat], duration, thumbnailId: await media(thumb, `${alt} (sample photograph)`), publishedAt: new Date(date), featured: true, status: 'PUBLISHED', description: 'Blender Foundation open film, shown as a stand-in.' } });

  const services = [
    ['production', 'Film and video production', 'Feature films, music videos and live sessions, from treatment to final grade.', ['Concept and treatment', 'Shoot and edit', 'Lyric and motion design'], 'A film crew at work on a western set'],
    ['distribution', 'Music distribution', 'Your music on every major platform, with clean metadata and clear reports.', ['Worldwide delivery', 'Release planning', 'Monthly statements'], 'A stage lit in green and blue'],
    ['publishing', 'Publishing and licensing', 'Registration, royalty collection and sync, so songwriters are paid.', ['Works registration', 'Royalty collection', 'Sync licensing'], 'Sheet music on a stand'],
    ['marketing', 'Artist and digital marketing', 'Release campaigns built for reels, playlists and fan communities.', ['Playlist pitching', 'Creator campaigns', 'YouTube channel growth'], 'A festival crowd under pink light'],
  ];
  for (const [i, [slug, title, summary, points, alt]] of services.entries()) await db.service.create({ data: { slug, title, summary, points, imageId: await media(`service-${slug}`, `${alt} (sample photograph)`), sortOrder: i, status: 'PUBLISHED', body: '<p>Tell visitors how this works, who it is for and what they can expect. Edit this text in Admin, Services.</p>' } });

  // Sample figures stay visible so the design can be judged; the notice bar says they are samples.
  for (const [i, [label, value, suffix]] of [['Years', 5, '+'], ['Albums', 12, ''], ['Artists', 8, ''], ['Songs', 48, '+'], ['Views (millions)', 10, '+']].entries()) await db.stat.create({ data: { label, value, suffix, sortOrder: i, status: 'PUBLISHED' } });

  for (const [n, slug, title, excerpt, date, alt] of [[1, 'welcome', 'Sample post: welcome to our new home', 'How to use this space for release news and signings.', '2026-11-10', 'A studio microphone beside a screen'], [2, 'in-the-studio', 'Sample post: in the studio', 'A look behind the next record.', '2026-10-28', 'A snare drum with sticks'], [3, 'on-stage', 'Sample post: on stage this season', 'Live dates and listening sessions.', '2026-10-12', 'Hands making a heart shape at a concert']])
    await db.blogPost.create({ data: { slug, title, excerpt, body: note, coverId: await media(`news-${n}`, alt), publishedAt: new Date(date), status: 'PUBLISHED', sortOrder: n } });

  // People's words and names are never invented as published content: these wait as drafts.
  await db.testimonial.create({ data: { quote: 'Add a real quote here, with permission.', name: 'Client name', role: 'Company', status: 'DRAFT' } });
  await db.partner.create({ data: { name: 'Partner name', status: 'DRAFT' } });
  await db.teamMember.create({ data: { name: 'Team member', role: 'Role', status: 'DRAFT' } });
  for (const [i, [year, title]] of [['Year one', 'Label founded'], ['Year two', 'First soundtrack'], ['Today', 'New website']].entries()) await db.milestone.create({ data: { year, title, text: 'Sample milestone.', sortOrder: i, status: 'DRAFT' } });
  log('Added sample content');
}
log('Done');
await db.$disconnect();
