import { PostCard } from '@/components/site/home-sections';
import { PageHero } from '@/components/site/section';
import { getPage, getPosts, getT } from '@/lib/data';
import { pageMeta } from '@/lib/seo';

export const generateMetadata = () => pageMeta('news');

export default async function NewsPage() {
  const [page, posts, t] = await Promise.all([getPage('news'), getPosts(), getT()]);
  return (
    <>
      <PageHero eyebrow={page?.eyebrow} title={page?.title ?? ''} titleTa={page?.titleTa} intro={page?.intro} image={page?.hero} />
      <div className="wrap py-14 sm:py-20">
        {!posts.length && <p className="text-xl">{t('common.empty')}</p>}
        <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{posts.map((p) => <li key={p.id}><PostCard p={p} level="h2" /></li>)}</ul>
      </div>
    </>
  );
}
