import Image from 'next/image';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/site/json-ld';
import { ReleaseCard } from '@/components/site/release-card';
import { VideoGrid } from '@/components/site/video-grid';
import { getArtist, getT } from '@/lib/data';
import { cleanHtml } from '@/lib/sanitize';
import { abs, buildMeta, imgUrl } from '@/lib/seo';
import { cn, safeHref } from '@/lib/utils';

type Props = { params: Promise<{ slug: string }> };
const slugOf = async (p: Props) => decodeURIComponent((await p.params).slug);

export async function generateMetadata(p: Props) {
  const a = await getArtist(await slugOf(p));
  return a ? buildMeta({ title: a.name, path: `/artists/${a.slug}`, metaTitle: a.metaTitle, metaDescription: a.metaDescription, ogImageId: a.ogImageId, image: a.photo, fallback: a.bio || a.role, type: 'profile' }) : {};
}

export default async function ArtistPage(p: Props) {
  const a = await getArtist(await slugOf(p));
  if (!a) notFound();
  const t = await getT();
  const socials = ((a.socials ?? []) as { network: string; url: string }[]).filter((s) => safeHref(s.url));
  return (
    <article>
      <div className="grid min-h-[min(100svh,60rem)] lg:grid-cols-2">
        <div className={cn('relative order-1 lg:order-2', a.photo ? 'aspect-4/5 lg:aspect-auto' : 'hidden bg-surface lg:block')}>
          {a.photo && <Image src={a.photo.url} alt={a.photo.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" preload fetchPriority="high" className="object-cover" />}
          {/* Keeps the menu readable over bright photographs. */}
          <div className="absolute inset-x-0 top-0 h-44 bg-linear-to-b from-ink/85 to-transparent" />
        </div>
        <div className="order-2 flex flex-col justify-end px-[clamp(1.25rem,3.4vw,3.5rem)] pt-12 pb-16 lg:order-1 lg:pt-40">
          {a.role && <p className="mb-4 font-semibold">{a.role}</p>}
          <h1 className="display h-xl">{a.name}</h1>
          {a.nameTa && <p lang="ta" className="display mt-3 text-2xl sm:text-3xl">{a.nameTa}</p>}
          {a.bio && <div className="prose mt-8" dangerouslySetInnerHTML={{ __html: cleanHtml(a.bio) }} />}
          {socials.length > 0 && <ul aria-label={t('artist.follow')} className="mt-8 flex flex-wrap gap-2.5">{socials.map((s) => <li key={s.url + s.network}><a href={s.url} target="_blank" rel="noopener noreferrer" className="btn btn-line min-h-11 px-5 text-[15px]">{s.network}<span className="sr-only"> ({t('common.external')})</span></a></li>)}</ul>}
        </div>
      </div>
      {a.releases.length > 0 && <section className="light section"><div className="wrap"><h2 className="display h-lg mb-10">{t('artist.releases')}</h2><div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-7 lg:grid-cols-4">{a.releases.map((r) => <ReleaseCard key={r.releaseId} r={r.release} t={t} />)}</div></div></section>}
      {a.videos.length > 0 && <section className="section"><div className="wrap"><h2 className="display h-lg mb-10">{t('artist.videos')}</h2><VideoGrid videos={a.videos.map((v) => v.video)} labels={{ play: t('common.watch'), close: t('nav.close') }} /></div></section>}
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'MusicGroup', name: a.name, ...(a.nameTa && { alternateName: a.nameTa }), url: abs(`/artists/${a.slug}`), image: imgUrl(a.photo), sameAs: socials.map((s) => s.url), album: a.releases.map((r) => ({ '@type': 'MusicAlbum', name: r.release.title, url: abs(`/releases/${r.release.slug}`) })) }} />
    </article>
  );
}
