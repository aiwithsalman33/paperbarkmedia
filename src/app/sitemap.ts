import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';
import { abs } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const q = { where: { status: 'PUBLISHED' as const }, select: { slug: true, updatedAt: true } };
  const [pages, releases, artists, posts] = await Promise.all([db.page.findMany(q), db.release.findMany(q), db.artist.findMany(q), db.blogPost.findMany(q)]);
  const item = (path: string, d: Date) => ({ url: abs(encodeURI(path)), lastModified: d });
  return [
    ...pages.map((p) => item(p.slug === 'home' ? '/' : `/${p.slug}`, p.updatedAt)),
    ...releases.map((p) => item(`/releases/${p.slug}`, p.updatedAt)),
    ...artists.map((p) => item(`/artists/${p.slug}`, p.updatedAt)),
    ...posts.map((p) => item(`/news/${p.slug}`, p.updatedAt)),
  ];
}
