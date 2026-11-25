import Link from 'next/link';
import { JsonLd } from '@/components/site/json-ld';
import { PageHero } from '@/components/site/section';
import { VideoGrid } from '@/components/site/video-grid';
import { getLooseVideos, getPage, getT, getVideoCategories } from '@/lib/data';
import { abs, pageMeta } from '@/lib/seo';
import { cn } from '@/lib/utils';

export const generateMetadata = () => pageMeta('videos');

export default async function VideosPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [{ category }, page, cats, loose, t] = await Promise.all([searchParams, getPage('videos'), getVideoCategories(), getLooseVideos(), getT()]);
  const active = cats.find((c) => c.slug === category);
  const shown = active ? [active] : cats;
  const labels = { play: t('common.watch'), close: t('nav.close') };
  const all = [...shown.flatMap((c) => c.videos), ...(active ? [] : loose)];
  return (
    <>
      <PageHero eyebrow={page?.eyebrow} title={page?.title ?? ''} titleTa={page?.titleTa} intro={page?.intro} image={page?.hero} />
      <div className="wrap py-12 sm:py-16">
        {cats.length > 1 && (
          <nav aria-label={t('filter.type')} className="mb-12">
            <ul className="flex flex-wrap gap-x-7 gap-y-2">
              {[{ slug: '', name: t('common.all') }, ...cats].map((c) => <li key={c.slug}><Link href={c.slug ? `/videos?category=${encodeURIComponent(c.slug)}` : '/videos'} aria-current={(active?.slug ?? '') === c.slug ? 'page' : undefined} className={cn('display h-md block border-b py-1', (active?.slug ?? '') === c.slug ? 'border-current' : 'border-transparent text-muted hover:text-paper')}>{c.name}</Link></li>)}
            </ul>
          </nav>
        )}
        {!all.length && <p className="text-xl">{t('common.empty')}</p>}
        <div className="space-y-20">
          {shown.map((c) => (
            <section key={c.id} id={c.slug}>
              <h2 className="display h-lg mb-3">{c.name}</h2>
              <p className="mb-8 text-muted">{c.description}</p>
              <VideoGrid videos={c.videos} labels={labels} />
            </section>
          ))}
          {!active && loose.length > 0 && <VideoGrid videos={loose} labels={labels} level="h2" />}
        </div>
      </div>
      {all.map((v) => <JsonLd key={v.id} data={{ '@context': 'https://schema.org', '@type': 'VideoObject', name: v.title, description: v.description || v.title, thumbnailUrl: v.thumbnail ? abs(v.thumbnail.url) : `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`, uploadDate: new Date(v.publishedAt).toISOString(), embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtubeId}`, contentUrl: `https://www.youtube.com/watch?v=${v.youtubeId}`, ...(v.duration && { duration: `PT${Math.floor(v.duration / 60)}M${v.duration % 60}S` }) }} />)}
    </>
  );
}
