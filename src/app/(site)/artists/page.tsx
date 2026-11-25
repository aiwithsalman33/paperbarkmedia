import { ArtistTile } from '@/components/site/home-sections';
import { PageHero } from '@/components/site/section';
import { getArtists, getPage, getT } from '@/lib/data';
import { pageMeta } from '@/lib/seo';

export const generateMetadata = () => pageMeta('artists');

export default async function ArtistsPage() {
  const [page, artists, t] = await Promise.all([getPage('artists'), getArtists(), getT()]);
  return (
    <>
      <PageHero eyebrow={page?.eyebrow} title={page?.title ?? ''} titleTa={page?.titleTa} intro={page?.intro} image={page?.hero} />
      {!artists.length && <p className="wrap py-16 text-xl">{t('common.empty')}</p>}
      <ul className="grid grid-cols-2 lg:grid-cols-4">{artists.map((a) => <li key={a.id}><ArtistTile a={a} level="h2" sizes="(min-width: 1024px) 25vw, 50vw" /></li>)}</ul>
    </>
  );
}
