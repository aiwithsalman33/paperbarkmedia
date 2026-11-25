import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getArtists, getFeaturedVideos, getHeroReleases, getLatestReleases, getPartners, getPlatforms, getPosts, getServices, getStats, getTestimonials, type Img, type T } from '@/lib/data';
import { cleanHtml } from '@/lib/sanitize';
import { cn, formatDate, safeHref } from '@/lib/utils';
import { CountUp } from './count-up';
import { Cover } from './cover';
import { HeroSlider, type Slide } from './hero-slider';
import { Rail } from './rail';
import { ReleaseCard } from './release-card';
import { Reveal } from './reveal';
import { Heading, SmartLink } from './section';
import { VideoGrid } from './video-grid';

/* eslint-disable @typescript-eslint/no-explicit-any */
type P = { c: Record<string, any>; t: T; media: Record<string, Img> };
const count = (c: Record<string, any>, d: number) => Math.min(24, Math.max(1, Number(c.count) || d));
const link = (label: unknown, href: unknown) => (label && safeHref(href as string) ? { label: String(label), href: safeHref(href as string) } : undefined);

export async function Hero({ c, t, media }: P) {
  const releases = c.showRelease ? await getHeroReleases() : [];
  const slides: Slide[] = [
    { id: 'company', image: media[c.imageId]?.url ?? '', kicker: c.eyebrow, title: c.title ?? '', titleTa: c.titleTa, text: c.text, primary: link(c.primaryLabel, c.primaryHref), secondary: link(c.secondaryLabel, c.secondaryHref) },
    ...releases.map((r) => ({ id: r.id, image: r.banner?.url ?? r.cover?.url ?? '', kicker: t('common.newRelease'), title: r.title, titleTa: r.titleTa, text: r.artists.map((a) => a.artist.name).join(', ') || r.subtitle, primary: { label: t('release.viewRelease'), href: `/releases/${r.slug}` } })),
  ];
  return <HeroSlider slides={slides} video={safeHref(c.videoUrl) || undefined} labels={{ pause: t('common.pause'), play: t('common.play'), slide: t('common.slide'), region: t('common.featured') }} />;
}

export async function Releases({ c, t }: P) {
  const list = await getLatestReleases(count(c, 10));
  if (!list.length) return null;
  return (
    <section className="section">
      <Rail heading={<Heading c={c} className="" action={false} />} label={c.title ?? ''} previous={t('common.previous')} next={t('common.next')}>
        {list.map((r) => <li key={r.id}><ReleaseCard r={r} t={t} sizes="(min-width: 1024px) 23vw, 60vw" /></li>)}
      </Rail>
      {c.primaryLabel && <div className="wrap mt-10"><SmartLink href={c.primaryHref} className="arrow">{c.primaryLabel} <ArrowRight className="size-5" aria-hidden /></SmartLink></div>}
    </section>
  );
}

export async function Platforms({ c, t }: P) {
  const list = await getPlatforms();
  if (!list.length) return null;
  return (
    <section className="border-t border-line">
      <div className="wrap flex flex-col gap-x-16 gap-y-6 py-12 lg:flex-row lg:items-center">
        {c.title && <h2 className="quiet shrink-0">{c.title}</h2>}
        <ul className="flex flex-1 flex-wrap gap-x-10 gap-y-4 lg:justify-between">
          {list.map((p) => {
            const inner = p.logo ? <Image src={p.logo.url} alt={p.name} width={p.logo.width} height={p.logo.height} sizes="160px" className="h-7 w-auto" /> : <span className="display text-xl">{p.name}</span>;
            return <li key={p.id}>{safeHref(p.url) ? <a href={p.url!} target="_blank" rel="noopener noreferrer" className="block py-1 hover:text-accent">{inner}<span className="sr-only"> ({t('common.external')})</span></a> : inner}</li>;
          })}
        </ul>
      </div>
    </section>
  );
}

export async function Videos({ c, t }: P) {
  const list = await getFeaturedVideos(count(c, 3));
  if (!list.length) return null;
  return <section className="section"><div className="wrap"><Heading c={c} action /><VideoGrid videos={list} feature labels={{ play: t('common.watch'), close: t('nav.close') }} /></div></section>;
}

/** Company statement beside the numbers. */
export async function Stats({ c }: P) {
  const list = await getStats();
  if (!list.length && !c.title) return null;
  return (
    <section className="light section">
      <div className="wrap">
        <Reveal>
          {c.eyebrow && <p className="mb-6 font-semibold">{c.eyebrow}</p>}
          {c.title && <h2 className="display max-w-[24ch] text-[clamp(2rem,4.6vw,4.4rem)] leading-[1.04]">{c.title}</h2>}
          {c.titleTa && <p lang="ta" className="display mt-4 text-2xl">{c.titleTa}</p>}
          {c.text && <p className="quiet mt-7 max-w-2xl text-lg sm:text-xl">{c.text}</p>}
        </Reveal>
        {list.length > 0 && (
          <dl className="mt-14 grid grid-cols-2 gap-x-8 gap-y-10 border-t border-line pt-10 sm:mt-20 sm:grid-cols-3 lg:grid-cols-5">
            {list.map((s) => (
              <div key={s.id} className="flex flex-col-reverse justify-end">
                <dt className="quiet mt-2">{s.label}</dt>
                <dd className="display text-[clamp(2.4rem,4.4vw,4rem)]"><CountUp value={s.value} />{s.suffix}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

export function Cta({ c, media }: P) {
  const img = media[c.imageId];
  return (
    <section className="relative flex min-h-[min(80svh,46rem)] items-end overflow-hidden">
      {img && <Image src={img.url} alt="" fill sizes="100vw" quality={75} className="object-cover" />}
      <div className="absolute inset-0 bg-linear-to-t from-ink/95 via-ink/50 to-ink/30" />
      <div className="wrap relative pt-40 pb-16 sm:pb-24">
        {c.eyebrow && <p className="mb-4 font-semibold">{c.eyebrow}</p>}
        <h2 className="display h-xl max-w-[13ch]">{c.title}</h2>
        {c.titleTa && <p lang="ta" className="display mt-3 text-2xl">{c.titleTa}</p>}
        {c.text && <p className="mt-6 max-w-xl text-lg sm:text-xl">{c.text}</p>}
        {c.primaryLabel && <SmartLink href={c.primaryHref} className="btn btn-accent mt-9">{c.primaryLabel} <ArrowRight className="size-5" aria-hidden /></SmartLink>}
      </div>
    </section>
  );
}

/** Edge-to-edge picture tiles, one for each part of the business. */
export async function Services({ c }: P) {
  const list = await getServices(count(c, 4));
  if (!list.length) return null;
  return (
    <section className="pt-[clamp(4.5rem,8vw,8rem)]">
      <div className="wrap"><Heading c={c} action /></div>
      <ul className="grid sm:grid-cols-2">
        {list.map((s) => (
          <li key={s.id}>
            <Link href={`/services#${s.slug}`} className="relative block overflow-hidden">
              <Cover img={s.image} label="" alt="" ratio="aspect-4/3 sm:aspect-16/10" sizes="(min-width: 640px) 50vw, 100vw" />
              <span className="absolute inset-0 bg-linear-to-t from-ink/90 via-ink/30 to-ink/10" />
              <span className="absolute inset-x-0 bottom-0 p-[clamp(1.25rem,3.4vw,3.5rem)]">
                <h3 className="display h-lg">{s.title}</h3>
                <span className="mt-3 block max-w-md">{s.summary}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function Artists({ c }: P) {
  const list = await getArtists(count(c, 8));
  if (!list.length) return null;
  return (
    <section className="pt-[clamp(4.5rem,8vw,8rem)]">
      <div className="wrap"><Heading c={c} action /></div>
      <ul className="grid grid-cols-2 lg:grid-cols-4">{list.map((a) => <li key={a.id}><ArtistTile a={a} sizes="(min-width: 1024px) 25vw, 50vw" /></li>)}</ul>
    </section>
  );
}

type ArtistData = { slug: string; name: string; nameTa: string | null; role: string | null; photo: Img | null };

/** Name over the photograph; black and white until you point at it. */
export function ArtistTile({ a, level = 'h3', sizes }: { a: ArtistData; level?: 'h2' | 'h3'; sizes: string }) {
  const H = level;
  return (
    <Link href={`/artists/${a.slug}`} className="relative block overflow-hidden">
      <span className="mono block"><Cover img={a.photo} label="" alt="" ratio="aspect-4/5" sizes={sizes} /></span>
      <span className="absolute inset-0 bg-linear-to-t from-ink/85 via-transparent to-transparent" />
      <span className="absolute inset-x-0 bottom-0 p-4 sm:p-7">
        <H className="display h-md">{a.name}</H>
        {a.role && <span className="mt-1 block text-[15px]">{a.role}</span>}
      </span>
    </Link>
  );
}

export async function Testimonials({ c }: P) {
  const list = await getTestimonials();
  if (!list.length) return null;
  return (
    <section className="light section">
      <div className="wrap">
        <Heading c={c} />
        <ul className={cn('grid gap-x-16 gap-y-12', list.length > 1 && 'lg:grid-cols-2')}>
          {list.map((q) => (
            <li key={q.id}>
              <figure>
                <blockquote className="display text-[clamp(1.5rem,2.6vw,2.4rem)] leading-[1.15]">{q.quote}</blockquote>
                <figcaption className="mt-6 flex items-center gap-4">
                  {q.photo && <Image src={q.photo.url} alt="" width={48} height={48} className="size-12 rounded-full object-cover" />}
                  <span><b className="block font-semibold">{q.name}</b>{q.role && <span className="quiet">{q.role}</span>}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export async function Partners({ c }: P) {
  const list = await getPartners();
  if (!list.length) return null;
  return (
    <section className="border-t border-line">
      <div className="wrap py-14">
        {c.title && <h2 className="quiet mb-8">{c.title}</h2>}
        <ul className="flex flex-wrap items-center gap-x-14 gap-y-8">
          {list.map((p) => {
            const inner = p.logo ? <Image src={p.logo.url} alt={p.name} width={p.logo.width} height={p.logo.height} sizes="200px" className="h-10 w-auto" /> : <span className="display text-xl">{p.name}</span>;
            return <li key={p.id}><SmartLink href={p.url}>{inner}</SmartLink>{!safeHref(p.url) && inner}</li>;
          })}
        </ul>
      </div>
    </section>
  );
}

export async function News({ c }: P) {
  const list = await getPosts(count(c, 3));
  if (!list.length) return null;
  return (
    <section className="light section">
      <div className="wrap">
        <Heading c={c} action />
        <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{list.map((p) => <li key={p.id}><PostCard p={p} /></li>)}</ul>
      </div>
    </section>
  );
}

export function PostCard({ p, level = 'h3' }: { p: { slug: string; title: string; excerpt: string | null; publishedAt: Date; cover: Img | null }; level?: 'h2' | 'h3' }) {
  const H = level;
  return (
    <Link href={`/news/${p.slug}`} className="block">
      <Cover img={p.cover} label={p.title} alt="" ratio="aspect-16/10" sizes="(min-width: 1024px) 33vw, 100vw" />
      <span className="quiet mt-5 block text-[15px]">{formatDate(p.publishedAt)}</span>
      <H className="display h-md mt-2">{p.title}</H>
      {p.excerpt && <span className="quiet mt-2 block">{p.excerpt}</span>}
    </Link>
  );
}

export function TextBlock({ c }: P) {
  return <section className="section"><div className="wrap"><Heading c={c} />{c.body && <div className="prose" dangerouslySetInnerHTML={{ __html: cleanHtml(c.body) }} />}</div></section>;
}

export const HOME: Record<string, (p: P) => React.ReactNode | Promise<React.ReactNode>> = { HERO: Hero, RELEASES: Releases, PLATFORMS: Platforms, VIDEOS: Videos, STATS: Stats, CTA: Cta, SERVICES: Services, ARTISTS: Artists, TESTIMONIALS: Testimonials, PARTNERS: Partners, NEWS: News, TEXT: TextBlock };
