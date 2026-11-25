import 'server-only';
import type { Metadata } from 'next';
import { getPage, getSettings, type Img } from './data';
import { siteUrl } from './email';
import { stripHtml } from './utils';

type Seo = { title: string; path: string; metaTitle?: string | null; metaDescription?: string | null; ogImageId?: string | null; image?: { id: string; alt: string } | null; fallback?: string | null; type?: 'website' | 'article' | 'profile'; home?: boolean };

/** One place that builds title, description, canonical link and sharing tags. */
export async function buildMeta(s: Seo): Promise<Metadata> {
  const { general, seo } = await getSettings();
  const base = s.metaTitle || s.title;
  const title = s.home ? (s.metaTitle || [general.siteName, general.tagline].filter(Boolean).join(': ')) : `${base} | ${general.siteName}`;
  const description = (s.metaDescription || stripHtml(s.fallback) || seo.description || '').slice(0, 200) || undefined;
  const imageId = s.ogImageId || s.image?.id || seo.ogImageId;
  const images = imageId ? [{ url: `/og/${imageId}`, width: 1200, height: 630, alt: s.image?.alt ?? general.siteName }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: s.path },
    ...(seo.noindex && { robots: { index: false, follow: false } }),
    openGraph: { title, description, url: s.path, siteName: general.siteName, type: s.type ?? 'website', locale: 'en_IN', images },
    twitter: { card: 'summary_large_image', title, description, images: images?.map((i) => i.url) },
  };
}

export async function pageMeta(slug: string, path = `/${slug}`): Promise<Metadata> {
  const p = await getPage(slug);
  if (!p) return {};
  return buildMeta({ title: p.title, path, metaTitle: p.metaTitle, metaDescription: p.metaDescription, ogImageId: p.ogImageId, image: p.hero, fallback: p.intro || p.body, home: slug === 'home' });
}

export const abs = (path: string) => (path.startsWith('http') ? path : siteUrl() + path);
export const imgUrl = (i?: Img | null) => (i ? abs(i.url) : undefined);
