import type { Field } from './fields';

export type Resource = {
  key: string;
  /** Prisma model name */
  model: string;
  label: string;
  singular: string;
  group: 'Music' | 'Video' | 'Company' | 'Writing';
  title: string;
  search: string[];
  columns: { name: string; label: string; kind?: 'date' | 'enum' }[];
  filters?: { name: string; label: string; options?: { value: string; label: string }[]; source?: string }[];
  image?: string;
  orderBy: Record<string, 'asc' | 'desc'>[];
  fields: Field[];
  /** Public address, used for the Preview and View buttons. */
  path?: (v: Record<string, unknown>) => string;
  intro: string;
};

export const STATUS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Published' },
];
export const RELEASE_TYPES = [
  { value: 'FILM', label: 'Film' },
  { value: 'INDEPENDENT', label: 'Independent' },
  { value: 'DEVOTIONAL', label: 'Devotional' },
];
export const NETWORKS = ['YouTube', 'Instagram', 'Facebook', 'X', 'Spotify', 'LinkedIn', 'Threads', 'Website'].map((n) => ({ value: n, label: n }));

const status = (d = 'DRAFT'): Field => ({ name: 'status', label: 'Status', type: 'select', options: STATUS, required: true, default: d, group: 'side' });
const order: Field = { name: 'sortOrder', label: 'Sort order', type: 'number', default: 0, required: true, group: 'side', help: 'Lower numbers come first.' };
const slug = (from: string): Field => ({ name: 'slug', label: 'Web address', type: 'slug', from, required: true, group: 'side', help: 'The last part of the page link. Changing it breaks old links.' });
const seo: Field[] = [
  { name: 'metaTitle', label: 'Search title', type: 'text', max: 70, group: 'seo', help: 'Up to about 60 characters. Leave empty to use the title.' },
  { name: 'metaDescription', label: 'Search description', type: 'textarea', max: 200, group: 'seo', help: 'One or two sentences, up to about 155 characters.' },
  { name: 'ogImageId', label: 'Sharing image', type: 'media', group: 'seo', help: 'Shown when the link is shared. Leave empty to use the main image.' },
];
const img = (name: string, label: string, required = false): Field => ({ name, label, type: 'media', group: 'side', required });

export const trackFields: Field[] = [
  { name: 'title', label: 'Track title', type: 'text', required: true },
  { name: 'titleTa', label: 'Title in Tamil', type: 'text' },
  { name: 'singers', label: 'Singers', type: 'text' },
  { name: 'composer', label: 'Composer', type: 'text' },
  { name: 'lyricist', label: 'Lyricist', type: 'text' },
  { name: 'duration', label: 'Length (m:ss)', type: 'duration' },
  { name: 'isrc', label: 'ISRC', type: 'text', max: 20 },
];

export const RESOURCES: Resource[] = [
  {
    key: 'releases', model: 'release', label: 'Releases', singular: 'release', group: 'Music', title: 'title', image: 'cover',
    intro: 'Albums, singles and soundtracks. Each one gets its own page.',
    search: ['title', 'titleTa', 'subtitle', 'language', 'genre'],
    columns: [{ name: 'type', label: 'Type', kind: 'enum' }, { name: 'language', label: 'Language' }, { name: 'releaseDate', label: 'Release date', kind: 'date' }],
    filters: [{ name: 'type', label: 'Type', options: RELEASE_TYPES }],
    orderBy: [{ releaseDate: 'desc' }],
    path: (v) => `/releases/${v.slug}`,
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'titleTa', label: 'Title in Tamil', type: 'text' },
      { name: 'subtitle', label: 'Film or artist line', type: 'text', help: 'Shown under the title, for example the film name.' },
      { name: 'artistIds', label: 'Artists', type: 'relations', source: 'artists' },
      { name: 'description', label: 'About this release', type: 'richtext' },
      { name: 'tracks', label: 'Tracklist', type: 'repeater', itemLabel: 'track', fields: trackFields },
      { name: 'credits', label: 'Credits', type: 'repeater', itemLabel: 'credit', fields: [{ name: 'role', label: 'Role', type: 'text', required: true }, { name: 'name', label: 'Name', type: 'text', required: true }] },
      { name: 'embedUrl', label: 'Player link', type: 'embed', help: 'Paste a Spotify, Apple Music, SoundCloud or YouTube link.' },
      { name: 'links', label: 'Streaming links', type: 'platformLinks', help: 'Only filled-in platforms appear on the page.' },
      status(), slug('title'), img('coverId', 'Cover art', true),
      { ...img('bannerId', 'Wide banner'), help: 'A landscape photograph, 2400 pixels wide or more. Used on the homepage and at the top of the release page.' },
      { name: 'type', label: 'Type', type: 'select', options: RELEASE_TYPES, required: true, default: 'INDEPENDENT', group: 'side' },
      { name: 'language', label: 'Language', type: 'text', required: true, default: 'Tamil', group: 'side' },
      { name: 'genre', label: 'Genre', type: 'text', required: true, group: 'side' },
      { name: 'releaseDate', label: 'Release date', type: 'date', required: true, group: 'side' },
      { name: 'featured', label: 'Feature this release', type: 'boolean', group: 'side', help: 'Featured releases appear in the homepage slideshow.' },
      { name: 'accent', label: 'Release colour', type: 'color', group: 'side', help: 'Tints this release page. Optional.' },
      { name: 'upc', label: 'UPC', type: 'text', max: 20, group: 'side' },
      order, ...seo,
    ],
  },
  {
    key: 'tracks', model: 'track', label: 'Tracks', singular: 'track', group: 'Music', title: 'title',
    intro: 'Every track across all releases. You can also edit tracks inside a release.',
    search: ['title', 'titleTa', 'singers', 'composer', 'lyricist', 'isrc'],
    columns: [{ name: 'release.title', label: 'Release' }, { name: 'singers', label: 'Singers' }],
    filters: [{ name: 'releaseId', label: 'Release', source: 'releases' }],
    orderBy: [{ releaseId: 'asc' }, { sortOrder: 'asc' }],
    fields: [{ name: 'releaseId', label: 'Release', type: 'relation', source: 'releases', required: true }, ...trackFields, status('PUBLISHED'), order],
  },
  {
    key: 'artists', model: 'artist', label: 'Artists', singular: 'artist', group: 'Music', title: 'name', image: 'photo',
    intro: 'Singers, composers and bands. Each one gets a profile page.',
    search: ['name', 'nameTa', 'role'],
    columns: [{ name: 'role', label: 'Role' }],
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    path: (v) => `/artists/${v.slug}`,
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'nameTa', label: 'Name in Tamil', type: 'text' },
      { name: 'role', label: 'Role', type: 'text', help: 'For example: Composer and singer' },
      { name: 'bio', label: 'Biography', type: 'richtext' },
      { name: 'socials', label: 'Social links', type: 'repeater', itemLabel: 'link', fields: [{ name: 'network', label: 'Network', type: 'select', options: NETWORKS, required: true, default: 'Instagram' }, { name: 'url', label: 'Link', type: 'link', required: true }] },
      status(), slug('name'), img('photoId', 'Photo'),
      { name: 'featured', label: 'Feature this artist', type: 'boolean', group: 'side' },
      order, ...seo,
    ],
  },
  {
    key: 'platforms', model: 'streamingPlatform', label: 'Streaming platforms', singular: 'platform', group: 'Music', title: 'name', image: 'logo',
    intro: 'The services shown on the homepage and offered on each release. Set one to Draft to hide it everywhere.',
    search: ['name', 'key'], columns: [{ name: 'key', label: 'Key' }], orderBy: [{ sortOrder: 'asc' }],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'key', label: 'Short key', type: 'slug', from: 'name', required: true, help: 'Links releases to this platform. Do not change it later.' },
      { name: 'url', label: 'Our page on this platform', type: 'link' },
      { name: 'color', label: 'Colour', type: 'color', group: 'side' }, img('logoId', 'Logo'), status('PUBLISHED'), order,
    ],
  },
  {
    key: 'videos', model: 'video', label: 'Videos', singular: 'video', group: 'Video', title: 'title', image: 'thumbnail',
    intro: 'YouTube videos, grouped by category.',
    search: ['title', 'titleTa', 'youtubeId'],
    columns: [{ name: 'category.name', label: 'Category' }, { name: 'publishedAt', label: 'Date', kind: 'date' }],
    filters: [{ name: 'categoryId', label: 'Category', source: 'video-categories' }],
    orderBy: [{ publishedAt: 'desc' }],
    path: () => '/videos',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'titleTa', label: 'Title in Tamil', type: 'text' },
      { name: 'youtubeId', label: 'YouTube link', type: 'youtube', required: true },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'categoryId', label: 'Category', type: 'relation', source: 'video-categories' },
      { name: 'releaseId', label: 'Release', type: 'relation', source: 'releases' },
      { name: 'artistIds', label: 'Artists', type: 'relations', source: 'artists' },
      status(), slug('title'),
      { name: 'publishedAt', label: 'Date', type: 'date', required: true, group: 'side' },
      { name: 'duration', label: 'Length (m:ss)', type: 'duration', group: 'side' },
      { name: 'featured', label: 'Show on homepage', type: 'boolean', group: 'side' },
      { ...img('thumbnailId', 'Thumbnail'), help: 'Leave empty to use the YouTube thumbnail.' }, order, ...seo,
    ],
  },
  {
    key: 'video-categories', model: 'videoCategory', label: 'Video categories', singular: 'category', group: 'Video', title: 'name',
    intro: 'Groups on the Videos page, like playlists.',
    search: ['name'], columns: [], orderBy: [{ sortOrder: 'asc' }], path: (v) => `/videos?category=${v.slug}`,
    fields: [{ name: 'name', label: 'Name', type: 'text', required: true }, { name: 'description', label: 'Description', type: 'textarea' }, status('PUBLISHED'), slug('name'), order],
  },
  {
    key: 'services', model: 'service', label: 'Services', singular: 'service', group: 'Company', title: 'title', image: 'image',
    intro: 'What Paper Bark Media offers.',
    search: ['title', 'summary'], columns: [{ name: 'summary', label: 'Summary' }], orderBy: [{ sortOrder: 'asc' }], path: (v) => `/services#${v.slug}`,
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'summary', label: 'Summary', type: 'textarea', required: true, max: 300 },
      { name: 'body', label: 'Details', type: 'richtext' },
      { name: 'points', label: 'Key points', type: 'list', help: 'One per line.' },
      status(), slug('title'), img('imageId', 'Image'), order, ...seo,
    ],
  },
  {
    key: 'team', model: 'teamMember', label: 'Team', singular: 'team member', group: 'Company', title: 'name', image: 'photo',
    intro: 'People shown on the About page.',
    search: ['name', 'role'], columns: [{ name: 'role', label: 'Role' }], orderBy: [{ sortOrder: 'asc' }], path: () => '/about',
    fields: [{ name: 'name', label: 'Name', type: 'text', required: true }, { name: 'role', label: 'Role', type: 'text', required: true }, { name: 'bio', label: 'Short bio', type: 'textarea' }, status(), img('photoId', 'Photo'), order],
  },
  {
    key: 'milestones', model: 'milestone', label: 'Milestones', singular: 'milestone', group: 'Company', title: 'title', image: 'image',
    intro: 'The timeline on the About page.',
    search: ['title', 'year'], columns: [{ name: 'year', label: 'Year' }], orderBy: [{ sortOrder: 'asc' }], path: () => '/about',
    fields: [{ name: 'year', label: 'Year', type: 'text', required: true, max: 20 }, { name: 'title', label: 'Title', type: 'text', required: true }, { name: 'text', label: 'Text', type: 'textarea' }, status(), img('imageId', 'Image'), order],
  },
  {
    key: 'testimonials', model: 'testimonial', label: 'Testimonials', singular: 'testimonial', group: 'Company', title: 'name', image: 'photo',
    intro: 'Quotes from real clients and artists. Get their permission first.',
    search: ['name', 'quote'], columns: [{ name: 'quote', label: 'Quote' }], orderBy: [{ sortOrder: 'asc' }], path: () => '/',
    fields: [{ name: 'quote', label: 'Quote', type: 'textarea', required: true, max: 600 }, { name: 'name', label: 'Name', type: 'text', required: true }, { name: 'role', label: 'Role or company', type: 'text' }, status(), img('photoId', 'Photo'), order],
  },
  {
    key: 'partners', model: 'partner', label: 'Partners', singular: 'partner', group: 'Company', title: 'name', image: 'logo',
    intro: 'Logos in the partner strip.',
    search: ['name'], columns: [{ name: 'url', label: 'Link' }], orderBy: [{ sortOrder: 'asc' }], path: () => '/',
    fields: [{ name: 'name', label: 'Name', type: 'text', required: true }, { name: 'url', label: 'Website', type: 'link' }, status(), img('logoId', 'Logo'), order],
  },
  {
    key: 'stats', model: 'stat', label: 'Stats', singular: 'stat', group: 'Company', title: 'label',
    intro: 'The big numbers on the homepage.',
    search: ['label'], columns: [{ name: 'value', label: 'Number' }, { name: 'suffix', label: 'Suffix' }], orderBy: [{ sortOrder: 'asc' }], path: () => '/',
    fields: [{ name: 'label', label: 'Label', type: 'text', required: true }, { name: 'value', label: 'Number', type: 'number', required: true }, { name: 'suffix', label: 'Suffix', type: 'text', max: 8, help: 'For example + or M+' }, status(), order],
  },
  {
    key: 'posts', model: 'blogPost', label: 'News posts', singular: 'post', group: 'Writing', title: 'title', image: 'cover',
    intro: 'News and blog articles.',
    search: ['title', 'excerpt', 'author'], columns: [{ name: 'author', label: 'Author' }, { name: 'publishedAt', label: 'Date', kind: 'date' }], orderBy: [{ publishedAt: 'desc' }], path: (v) => `/news/${v.slug}`,
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true }, { name: 'excerpt', label: 'Summary', type: 'textarea', max: 400 }, { name: 'body', label: 'Article', type: 'richtext', required: true },
      status(), slug('title'), img('coverId', 'Cover image'), { name: 'author', label: 'Author', type: 'text', group: 'side' }, { name: 'publishedAt', label: 'Date', type: 'date', required: true, group: 'side' }, order, ...seo,
    ],
  },
  {
    key: 'pages', model: 'page', label: 'Pages', singular: 'page', group: 'Writing', title: 'title', image: 'hero',
    intro: 'Headings, text and SEO for every page, plus any extra pages you add.',
    search: ['title', 'slug'], columns: [{ name: 'slug', label: 'Address' }], orderBy: [{ system: 'desc' }, { sortOrder: 'asc' }],
    path: (v) => (v.slug === 'home' ? '/' : `/${v.slug}`),
    fields: [
      { name: 'eyebrow', label: 'Small heading', type: 'text' }, { name: 'title', label: 'Title', type: 'text', required: true }, { name: 'titleTa', label: 'Title in Tamil', type: 'text' },
      { name: 'intro', label: 'Introduction', type: 'textarea' }, { name: 'body', label: 'Main text', type: 'richtext' },
      { name: 'blocksTitle', label: 'Cards heading', type: 'text' },
      { name: 'blocks', label: 'Cards', type: 'repeater', itemLabel: 'card', help: 'For example mission and vision, or the submission steps.', fields: [{ name: 'title', label: 'Title', type: 'text', required: true }, { name: 'text', label: 'Text', type: 'textarea', required: true }] },
      status(), slug('title'), img('heroId', 'Header image'), order, ...seo,
    ],
  },
];

export const resource = (key: string) => RESOURCES.find((r) => r.key === key);
