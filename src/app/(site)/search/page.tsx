import type { Metadata } from 'next';
import Form from 'next/form';
import { ArtistTile, PostCard } from '@/components/site/home-sections';
import { ReleaseCard } from '@/components/site/release-card';
import { VideoGrid } from '@/components/site/video-grid';
import { getT, searchAll } from '@/lib/data';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())('search.title'), robots: { index: false } };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const q = (typeof raw === 'string' ? raw : '').trim().slice(0, 80);
  const [t, r] = await Promise.all([getT(), q ? searchAll(q) : null]);
  const none = r && !r.releases.length && !r.artists.length && !r.videos.length && !r.posts.length;
  return (
    <div className="wrap pt-40 pb-24 sm:pt-48">
      <h1 className="display h-xl mb-10">{t('search.title')}</h1>
      <Form action="/search" className="mb-14 flex max-w-2xl gap-3">
        <input type="search" name="q" defaultValue={q} placeholder={t('search.placeholder')} aria-label={t('search.placeholder')} className="field" />
        <button className="btn btn-accent">{t('nav.search')}</button>
      </Form>
      <p role="status" className="mb-8 text-lg text-muted">{none ? t('search.none') : q ? `${t('search.results')} "${q}"` : ''}</p>
      <div className="space-y-16">
        {!!r?.releases.length && <section><h2 className="display h-md mb-6">{t('search.releases')}</h2><div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">{r.releases.map((x) => <ReleaseCard key={x.id} r={x} t={t} />)}</div></section>}
        {!!r?.artists.length && <section><h2 className="display h-md mb-6">{t('search.artists')}</h2><ul className="grid grid-cols-2 lg:grid-cols-4">{r.artists.map((x) => <li key={x.id}><ArtistTile a={x} sizes="(min-width: 1024px) 25vw, 50vw" /></li>)}</ul></section>}
        {!!r?.videos.length && <section><h2 className="display h-md mb-6">{t('search.videos')}</h2><VideoGrid videos={r.videos} labels={{ play: t('common.watch'), close: t('nav.close') }} /></section>}
        {!!r?.posts.length && <section><h2 className="display h-md mb-6">{t('search.news')}</h2><ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{r.posts.map((x) => <li key={x.id}><PostCard p={x} /></li>)}</ul></section>}
      </div>
    </div>
  );
}
