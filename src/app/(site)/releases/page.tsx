import Form from 'next/form';
import Link from 'next/link';
import { ReleaseCard } from '@/components/site/release-card';
import { PageHero } from '@/components/site/section';
import { getFacets, getPage, getT, searchReleases } from '@/lib/data';
import { pageMeta } from '@/lib/seo';
import { cn } from '@/lib/utils';

export const generateMetadata = () => pageMeta('releases');

export default async function ReleasesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const get = (k: string) => (typeof raw[k] === 'string' ? (raw[k] as string).slice(0, 80) : '');
  const f = { type: get('type'), language: get('language'), genre: get('genre'), year: get('year'), q: get('q').trim(), page: Number(get('page')) || 1 };
  const [page, facets, result, t] = await Promise.all([getPage('releases'), getFacets(), searchReleases(f), getT()]);
  const href = (change: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ type: f.type, language: f.language, genre: f.genre, year: f.year, q: f.q, ...change })) if (v) p.set(k, v);
    return `/releases${p.size ? `?${p}` : ''}`;
  };
  const filtered = !!(f.type || f.language || f.genre || f.year || f.q);
  const selects = [['language', t('filter.language'), facets.languages], ['genre', t('filter.genre'), facets.genres], ['year', t('filter.year'), facets.years]] as const;
  return (
    <>
      <PageHero eyebrow={page?.eyebrow} title={page?.title ?? ''} titleTa={page?.titleTa} intro={page?.intro} image={page?.hero} />
      <div className="wrap py-12 sm:py-16">
        <nav aria-label={t('filter.type')} className="mb-8">
          <ul className="flex flex-wrap gap-x-8 gap-y-2">
            {['', ...facets.types].map((v) => <li key={v}><Link href={href({ type: v })} aria-current={f.type === v ? 'page' : undefined} className={cn('display h-md block border-b py-1', f.type === v ? 'border-current' : 'border-transparent text-muted hover:text-paper')}>{v ? t(`type.${v as 'FILM'}`) : t('common.all')}</Link></li>)}
          </ul>
        </nav>
        <Form action="/releases" className="mb-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_auto]" key={href({})}>
          {f.type && <input type="hidden" name="type" value={f.type} />}
          <input type="search" name="q" defaultValue={f.q} placeholder={t('filter.search')} aria-label={t('filter.search')} className="field" />
          {selects.map(([name, label, values]) => <select key={name} name={name} defaultValue={f[name]} aria-label={label} className="field"><option value="">{label}: {t('common.all')}</option>{values.map((v) => <option key={v}>{v}</option>)}</select>)}
          <button className="btn btn-line">{t('filter.apply')}</button>
        </Form>
        <p className="mb-8 text-muted" role="status">{result.total} {t('filter.results')} {filtered && <Link href="/releases" className="textlink ml-3">{t('filter.clear')}</Link>}</p>
        {!result.items.length && <p className="text-xl">{t('filter.none')}</p>}
        <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-7 md:grid-cols-3 lg:grid-cols-4">{result.items.map((r) => <ReleaseCard key={r.id} r={r} t={t} level="h2" />)}</div>
        {result.pages > 1 && (
          <nav aria-label={t('common.page')} className="mt-16 flex items-center justify-center gap-6">
            {result.page > 1 && <Link rel="prev" className="btn btn-line" href={href({ page: String(result.page - 1) })}>{t('common.previous')}</Link>}
            <span>{t('common.page')} {result.page} {t('common.of')} {result.pages}</span>
            {result.page < result.pages && <Link rel="next" className="btn btn-line" href={href({ page: String(result.page + 1) })}>{t('common.next')}</Link>}
          </nav>
        )}
      </div>
    </>
  );
}
