import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { PageHero, SmartLink } from '@/components/site/section';
import { getPage, getServices, getT } from '@/lib/data';
import { cleanHtml } from '@/lib/sanitize';
import { pageMeta } from '@/lib/seo';
import { cn } from '@/lib/utils';

export const generateMetadata = () => pageMeta('services');

export default async function ServicesPage() {
  const [page, services, t] = await Promise.all([getPage('services'), getServices(), getT()]);
  return (
    <>
      <PageHero eyebrow={page?.eyebrow} title={page?.title ?? ''} titleTa={page?.titleTa} intro={page?.intro} image={page?.hero} />
      {!services.length && <p className="wrap py-16 text-xl">{t('common.empty')}</p>}
      {services.map((s, i) => (
        <section key={s.id} id={s.slug} className="grid lg:min-h-[44rem] lg:grid-cols-2">
          {s.image && <div className={cn('relative min-h-80', i % 2 === 1 && 'lg:order-2')}><Image src={s.image.url} alt={s.image.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" /></div>}
          <div className={cn('flex flex-col justify-center px-[clamp(1.25rem,5vw,6rem)] py-16 sm:py-24', i % 2 === 0 && 'light')}>
            <h2 className="display h-lg">{s.title}</h2>
            <p className="mt-5 max-w-lg text-xl">{s.summary}</p>
            {s.body && <div className="prose quiet mt-6" dangerouslySetInnerHTML={{ __html: cleanHtml(s.body) }} />}
            {Array.isArray(s.points) && s.points.length > 0 && <ul className="mt-8 max-w-lg border-t border-line">{(s.points as string[]).map((x) => <li key={x} className="border-b border-line py-3 text-lg">{x}</li>)}</ul>}
            <div className="mt-9"><SmartLink href="/contact" className="arrow">{t('services.enquire')} <ArrowRight className="size-5" aria-hidden /></SmartLink></div>
          </div>
        </section>
      ))}
    </>
  );
}
