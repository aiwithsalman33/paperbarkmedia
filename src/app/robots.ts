import type { MetadataRoute } from 'next';
import { getSettings } from '@/lib/data';
import { abs } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { seo } = await getSettings();
  return seo.noindex ? { rules: { userAgent: '*', disallow: '/' } } : { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/search'] }, sitemap: abs('/sitemap.xml') };
}
