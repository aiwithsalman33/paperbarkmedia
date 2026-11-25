import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { draftMode } from 'next/headers';
import type { Media, Prisma, ReleaseType } from '@prisma/client';
import { db } from './db';
import { LABELS } from './labels.mjs';
import { SETTINGS } from './settings';

/** Every admin save clears this tag, so the public site updates straight away. */
export const CONTENT_TAG = 'content';

const isDraft = cache(async () => (await draftMode()).isEnabled);

/** Database read, cached until the next admin save. Preview mode always reads fresh and includes drafts. */
async function cached<T>(key: string, fn: (vis: { status?: 'PUBLISHED' }) => Promise<T>): Promise<T> {
  if (await isDraft()) return JSON.parse(JSON.stringify(await fn({}))) as T;
  return unstable_cache(() => fn({ status: 'PUBLISHED' }), [key], { tags: [CONTENT_TAG], revalidate: 3600 })();
}

/** Uncached read for anything keyed by the visitor's URL, so made-up addresses cannot fill the cache. */
async function fresh<T>(fn: (vis: { status?: 'PUBLISHED' }) => Promise<T>): Promise<T> {
  return fn((await isDraft()) ? {} : { status: 'PUBLISHED' });
}

export type Img = Pick<Media, 'id' | 'url' | 'alt' | 'width' | 'height'>;

// ---------- Settings ----------

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Settings = Record<keyof typeof SETTINGS, Record<string, any>> & { media: Record<string, Img> };

export const getSettings = cache(
  (): Promise<Settings> =>
    cached('settings', async () => {
      const rows = await db.siteSetting.findMany();
      const out: any = {};
      for (const [key, def] of Object.entries(SETTINGS)) {
        const saved = (rows.find((r) => r.key === key)?.value ?? {}) as Record<string, unknown>;
        out[key] = { ...Object.fromEntries(def.fields.filter((f) => f.default !== undefined).map((f) => [f.name, f.default])), ...Object.fromEntries(Object.entries(saved).filter(([, v]) => v !== null && v !== '')) };
      }
      out.media = await mediaMap([out.general.logoId, out.general.faviconId, out.seo.ogImageId]);
      return out;
    }),
);

async function mediaMap(ids: (string | null | undefined)[]): Promise<Record<string, Img>> {
  const rows = await db.media.findMany({ where: { id: { in: ids.filter((x): x is string => !!x) } }, select: { id: true, url: true, alt: true, width: true, height: true } });
  return Object.fromEntries(rows.map((m) => [m.id, m]));
}

/** Returns a function that looks up interface wording: t('form.send'). */
export async function getT() {
  const { labels } = await getSettings();
  return (key: keyof typeof LABELS) => (labels[key] as string) ?? LABELS[key];
}
export type T = Awaited<ReturnType<typeof getT>>;

// ---------- Pages and homepage ----------

export const getPage = cache((slug: string) => fresh((vis) => db.page.findFirst({ where: { slug, ...vis }, include: { hero: true } })));
export const getPages = () => cached('pages', (vis) => db.page.findMany({ where: vis, select: { slug: true, system: true, updatedAt: true } }));

export const getHome = () =>
  cached('home', async () => {
    const sections = await db.homepageSection.findMany({ where: { visible: true }, orderBy: { sortOrder: 'asc' } });
    const media = await mediaMap(sections.map((s) => (s.content as any)?.imageId));
    return { sections: sections.map((s) => ({ id: s.id, type: s.type, content: (s.content ?? {}) as Record<string, any> })), media };
  });

// ---------- Releases ----------

const releaseCard = {
  id: true, slug: true, title: true, titleTa: true, subtitle: true, type: true, language: true, genre: true, releaseDate: true, accent: true, links: true, status: true, cover: true, updatedAt: true,
} satisfies Prisma.ReleaseSelect;
export type ReleaseCardData = Prisma.ReleaseGetPayload<{ select: typeof releaseCard }>;

const newest = [{ releaseDate: 'desc' as const }, { sortOrder: 'asc' as const }];

export const getLatestReleases = (n: number) => cached(`releases:latest:${n}`, (vis) => db.release.findMany({ where: vis, orderBy: newest, take: n, select: releaseCard }));

/** Slideshow: featured releases, or the newest one when none is marked. */
export const getHeroReleases = () =>
  cached('releases:hero', async (vis) => {
    const select = { ...releaseCard, bannerId: true, artists: { where: { artist: vis }, select: { artist: { select: { name: true } } }, orderBy: { sortOrder: 'asc' as const } } };
    let rows = await db.release.findMany({ where: { ...vis, featured: true }, orderBy: newest, take: 4, select });
    if (!rows.length) rows = await db.release.findMany({ where: vis, orderBy: newest, take: 1, select });
    const media = await mediaMap(rows.map((r) => r.bannerId));
    return rows.map((r) => ({ ...r, banner: r.bannerId ? (media[r.bannerId] ?? null) : null }));
  });

export const getBanner = async (id: string | null): Promise<Img | null> => (id ? ((await mediaMap([id]))[id] ?? null) : null);

export const getRelease = cache((slug: string) =>
  fresh((vis) =>
    db.release.findFirst({
      where: { slug, ...vis },
      include: {
        cover: true,
        tracks: { where: vis, orderBy: { sortOrder: 'asc' } },
        artists: { where: { artist: vis }, orderBy: { sortOrder: 'asc' }, include: { artist: { include: { photo: true } } } },
        videos: { where: vis, orderBy: { publishedAt: 'desc' }, include: { thumbnail: true, category: true } },
      },
    }),
  ),
);

export const getRelated = (r: { id: string; type: ReleaseType; language: string; genre: string; artists: { artistId: string }[] }) =>
  fresh(async (vis) => {
    const ids = r.artists.map((a) => a.artistId);
    const close = await db.release.findMany({ where: { ...vis, id: { not: r.id }, OR: [{ artists: { some: { artistId: { in: ids } } } }, { genre: r.genre }, { type: r.type }] }, orderBy: newest, take: 4, select: releaseCard });
    return close;
  });

export const PAGE_SIZE = 12;
export type ReleaseQuery = { type?: string; language?: string; genre?: string; year?: string; q?: string; page: number };

export async function searchReleases(f: ReleaseQuery) {
  const vis = (await isDraft()) ? {} : { status: 'PUBLISHED' as const };
  const year = /^\d{4}$/.test(f.year ?? '') ? Number(f.year) : undefined;
  const where: Prisma.ReleaseWhereInput = {
    ...vis,
    ...(['FILM', 'INDEPENDENT', 'DEVOTIONAL'].includes(f.type ?? '') && { type: f.type as ReleaseType }),
    ...(f.language && { language: f.language }),
    ...(f.genre && { genre: f.genre }),
    ...(year && { releaseDate: { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) } }),
    ...(f.q && { OR: [...(['title', 'titleTa', 'subtitle'] as const).map((k) => ({ [k]: { contains: f.q, mode: 'insensitive' as const } })), { artists: { some: { artist: { name: { contains: f.q, mode: 'insensitive' as const } } } } }, { tracks: { some: { title: { contains: f.q, mode: 'insensitive' as const } } } }] }),
  };
  const total = await db.release.count({ where });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, f.page || 1), pages);
  const items = await db.release.findMany({ where, orderBy: newest, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: releaseCard });
  return { items, total, page, pages };
}

export const getFacets = () =>
  cached('releases:facets', async (vis) => {
    const rows = await db.release.findMany({ where: vis, select: { language: true, genre: true, releaseDate: true, type: true } });
    const uniq = (a: string[]) => [...new Set(a)].sort();
    return { languages: uniq(rows.map((r) => r.language)), genres: uniq(rows.map((r) => r.genre)), types: uniq(rows.map((r) => r.type)), years: uniq(rows.map((r) => String(new Date(r.releaseDate).getUTCFullYear()))).reverse() };
  });

// ---------- Artists, videos, posts and lists ----------

export const getArtists = (n?: number) => cached(`artists:${n ?? 'all'}`, (vis) => db.artist.findMany({ where: vis, orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { name: 'asc' }], take: n, include: { photo: true } }));

export const getArtist = cache((slug: string) =>
  fresh((vis) =>
    db.artist.findFirst({
      where: { slug, ...vis },
      include: {
        photo: true,
        releases: { where: { release: vis }, include: { release: { select: releaseCard } }, orderBy: { release: { releaseDate: 'desc' } } },
        videos: { where: { video: vis }, include: { video: { include: { thumbnail: true, category: true } } } },
      },
    }),
  ),
);

export const getVideoCategories = () =>
  cached('videos:categories', (vis) => db.videoCategory.findMany({ where: { ...vis, videos: { some: vis } }, orderBy: { sortOrder: 'asc' }, include: { videos: { where: vis, orderBy: [{ publishedAt: 'desc' }], include: { thumbnail: true, category: true } } } }));
export const getLooseVideos = () => cached('videos:loose', (vis) => db.video.findMany({ where: { ...vis, categoryId: null }, orderBy: { publishedAt: 'desc' }, include: { thumbnail: true, category: true } }));
export const getFeaturedVideos = (n: number) => cached(`videos:featured:${n}`, (vis) => db.video.findMany({ where: vis, orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }], take: n, include: { thumbnail: true, category: true } }));
export type VideoData = Awaited<ReturnType<typeof getFeaturedVideos>>[number];

export const getServices = (n?: number) => cached(`services:${n ?? 'all'}`, (vis) => db.service.findMany({ where: vis, orderBy: { sortOrder: 'asc' }, take: n, include: { image: true } }));
export const getTeam = () => cached('team', (vis) => db.teamMember.findMany({ where: vis, orderBy: { sortOrder: 'asc' }, include: { photo: true } }));
export const getMilestones = () => cached('milestones', (vis) => db.milestone.findMany({ where: vis, orderBy: { sortOrder: 'asc' }, include: { image: true } }));
export const getTestimonials = () => cached('testimonials', (vis) => db.testimonial.findMany({ where: vis, orderBy: { sortOrder: 'asc' }, include: { photo: true } }));
export const getPartners = () => cached('partners', (vis) => db.partner.findMany({ where: vis, orderBy: { sortOrder: 'asc' }, include: { logo: true } }));
export const getStats = () => cached('stats', (vis) => db.stat.findMany({ where: vis, orderBy: { sortOrder: 'asc' } }));
export const getPlatforms = () => cached('platforms', (vis) => db.streamingPlatform.findMany({ where: vis, orderBy: { sortOrder: 'asc' }, include: { logo: true } }));

export const getPosts = (n?: number) => cached(`posts:${n ?? 'all'}`, (vis) => db.blogPost.findMany({ where: vis, orderBy: { publishedAt: 'desc' }, take: n, include: { cover: true }, omit: { body: true } }));
export const getPost = cache((slug: string) => fresh((vis) => db.blogPost.findFirst({ where: { slug, ...vis }, include: { cover: true } })));

export async function searchAll(q: string) {
  const vis = { status: 'PUBLISHED' as const };
  const has = { contains: q, mode: 'insensitive' as const };
  const [releases, artists, videos, posts] = await Promise.all([
    searchReleases({ q, page: 1 }).then((r) => r.items),
    db.artist.findMany({ where: { ...vis, OR: [{ name: has }, { nameTa: has }] }, take: 8, include: { photo: true } }),
    db.video.findMany({ where: { ...vis, OR: [{ title: has }, { titleTa: has }] }, take: 8, include: { thumbnail: true, category: true } }),
    db.blogPost.findMany({ where: { ...vis, OR: [{ title: has }, { excerpt: has }] }, take: 8, include: { cover: true }, omit: { body: true } }),
  ]);
  return { releases, artists, videos, posts };
}
