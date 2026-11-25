import { Cover } from '@/components/site/cover';
import { Blocks, PageHero } from '@/components/site/section';
import { getMilestones, getPage, getT, getTeam } from '@/lib/data';
import { cleanHtml } from '@/lib/sanitize';
import { pageMeta } from '@/lib/seo';

export const generateMetadata = () => pageMeta('about');

export default async function AboutPage() {
  const [page, team, milestones, t] = await Promise.all([getPage('about'), getTeam(), getMilestones(), getT()]);
  return (
    <>
      <PageHero eyebrow={page?.eyebrow} title={page?.title ?? ''} titleTa={page?.titleTa} intro={page?.intro} image={page?.hero} />
      {page?.body && <section className="section"><div className="wrap"><div className="prose max-w-[52ch] text-xl sm:text-2xl sm:leading-relaxed" dangerouslySetInnerHTML={{ __html: cleanHtml(page.body) }} /></div></section>}
      {Array.isArray(page?.blocks) && page.blocks.length > 0 && <section className="light section"><div className="wrap"><Blocks title={page.blocksTitle} blocks={page.blocks} /></div></section>}
      {milestones.length > 0 && (
        <section className="section">
          <div className="wrap">
            <h2 className="display h-lg mb-12">{t('about.timeline')}</h2>
            <ol>
              {milestones.map((m) => (
                <li key={m.id} className="grid gap-x-12 gap-y-3 border-t border-line py-8 sm:grid-cols-[1fr_3fr]">
                  <span className="display h-md">{m.year}</span>
                  <div><h3 className="display h-md">{m.title}</h3>{m.text && <p className="quiet mt-2 max-w-xl text-lg">{m.text}</p>}{m.image && <Cover img={m.image} label={m.title} ratio="aspect-video" sizes="40rem" className="mt-6 max-w-2xl" />}</div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
      {team.length > 0 && (
        <section className="section border-t border-line">
          <div className="wrap">
            <h2 className="display h-lg mb-12">{t('about.team')}</h2>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-7 lg:grid-cols-4">
              {team.map((m) => <li key={m.id}><Cover img={m.photo} label={m.name} ratio="aspect-4/5" sizes="(min-width: 1024px) 25vw, 50vw" /><h3 className="display h-sm mt-4">{m.name}</h3><p className="quiet">{m.role}</p>{m.bio && <p className="quiet mt-2">{m.bio}</p>}</li>)}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
