import { HOME } from '@/components/site/home-sections';
import { getHome, getT } from '@/lib/data';
import { pageMeta } from '@/lib/seo';

export const generateMetadata = () => pageMeta('home', '/');

export default async function HomePage() {
  const [{ sections, media }, t] = await Promise.all([getHome(), getT()]);
  return sections.map((s, i) => {
    const Section = HOME[s.type];
    return Section ? (
      <div key={s.id} className={i > 0 ? 'later' : undefined}>
        <Section c={s.content} t={t} media={media} />
      </div>
    ) : null;
  });
}
