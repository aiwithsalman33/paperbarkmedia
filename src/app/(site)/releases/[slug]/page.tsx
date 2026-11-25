import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Cover } from '@/components/site/cover';
import { JsonLd } from '@/components/site/json-ld';
import { Player } from '@/components/site/player';
import { ReleaseCard } from '@/components/site/release-card';
import { VideoGrid } from '@/components/site/video-grid';
import { getBanner, getPlatforms, getRelated, getRelease, getT } from '@/lib/data';
import { cleanHtml } from '@/lib/sanitize';
import { abs, buildMeta, imgUrl } from '@/lib/seo';
import { embedUrl, formatDate, formatDuration, safeHref } from '@/lib/utils';

type Props = { params: Promise<{ slug: string }> };
const slugOf = async (p: Props) => decodeURIComponent((await p.params).slug);

export async function generateMetadata(p: Props) {
  const r = await getRelease(await slugOf(p));
  if (!r) return {};
  const names = r.artists.map((a) => a.artist.name).join(', ');
  return buildMeta({ title: names ? `${r.title} by ${names}` : r.title, path: `/releases/${r.slug}`, metaTitle: r.metaTitle, metaDescription: r.metaDescription, ogImageId: r.ogImageId, image: r.cover, fallback: r.description });
}

export default async function ReleasePage(p: Props) {
  const r = await getRelease(await slugOf(p));
  if (!r) notFound();
  const [t, platforms, related, banner] = await Promise.all([getT(), getPlatforms(), getRelated(r), getBanner(r.bannerId)]);
  const saved = (r.links ?? {}) as Record<string, string>;
  const links = platforms.filter((x) => safeHref(saved[x.key])).map((x) => ({ ...x, href: saved[x.key] }));
  const credits = (r.credits ?? []) as { role: string; name: string }[];
  const player = embedUrl(r.embedUrl);
  const backdrop = banner ?? r.cover;
  return (
    <article>
      <div className="relative overflow-hidden">
        {/* Without a wide banner, a tiny copy of the cover is enough: it is blurred anyway. */}
        {backdrop && <Image src={backdrop.url} alt="" fill sizes={banner ? '100vw' : '64px'} quality={60} preload={!!banner} fetchPriority={banner ? 'high' : 'low'} className={banner ? 'object-cover opacity-60' : 'scale-125 object-cover opacity-45 blur-2xl'} />}
        <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/55 to-ink/60" />
        <div className="wrap relative grid items-end gap-x-16 gap-y-10 pt-32 pb-14 sm:pt-44 sm:pb-20 md:grid-cols-[minmax(0,28rem)_1fr]">
          <Cover img={r.cover} label={r.title} sizes="(min-width: 768px) 28rem, 90vw" priority={!banner} />
          <div>
            <p className="mb-4 font-semibold"><Link href={`/releases?type=${r.type}`} className="textlink">{t(`type.${r.type}`)}</Link></p>
            <h1 className="display text-[clamp(2.75rem,6.4vw,6.5rem)] leading-[0.95]">{r.title}</h1>
            {r.titleTa && <p lang="ta" className="display mt-3 text-2xl sm:text-3xl">{r.titleTa}</p>}
            {r.artists.length > 0 && <p className="mt-6 text-xl">{r.artists.map((a, i) => <span key={a.artistId}>{i > 0 && ', '}<Link href={`/artists/${a.artist.slug}`} className="textlink">{a.artist.name}</Link></span>)}</p>}
            <p className="mt-3">{[r.subtitle, r.language, r.genre].filter(Boolean).join(', ')}. {t('release.released')} <time dateTime={new Date(r.releaseDate).toISOString().slice(0, 10)}>{formatDate(r.releaseDate)}</time></p>
            {links.length > 0 && (
              <div className="mt-8">
                <h2 className="mb-3 font-semibold">{t('release.listen')}</h2>
                <ul className="flex flex-wrap gap-2.5">{links.map((l, i) => <li key={l.key}><a href={l.href} target="_blank" rel="noopener noreferrer" className={i === 0 ? 'btn btn-accent' : 'btn btn-line'}>{l.name}<span className="sr-only"> ({t('common.external')})</span></a></li>)}</ul>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="wrap grid gap-x-20 gap-y-16 py-16 sm:py-24 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-16">
          {player && <Player src={player} title={r.title} label={t('release.loadPlayer')} />}
          {r.tracks.length > 0 && (
            <section>
              <h2 className="display h-md mb-6">{t('release.tracklist')}</h2>
              <ol className="border-t border-line">
                {r.tracks.map((k, i) => (
                  <li key={k.id} className="grid grid-cols-[2.2rem_1fr_auto] items-baseline gap-3 border-b border-line py-4">
                    <span className="text-muted tabular-nums" aria-hidden>{i + 1}</span>
                    <span><span className="block text-lg font-medium">{k.title}</span>{k.titleTa && <span lang="ta" className="block">{k.titleTa}</span>}<span className="block text-muted">{[k.singers, k.composer, k.lyricist].filter(Boolean).join(', ')}</span></span>
                    <span className="text-muted tabular-nums">{formatDuration(k.duration)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {r.description && <section><h2 className="display h-md mb-6">{t('release.about')}</h2><div className="prose" dangerouslySetInnerHTML={{ __html: cleanHtml(r.description) }} /></section>}
        </div>
        {credits.length > 0 && (
          <section>
            <h2 className="display h-md mb-6">{t('release.credits')}</h2>
            <dl className="border-t border-line">{credits.map((c, i) => <div key={i} className="border-b border-line py-4"><dt className="text-muted">{c.role}</dt><dd className="text-lg">{c.name}</dd></div>)}</dl>
          </section>
        )}
      </div>
      {r.videos.length > 0 && <section className="wrap pb-24"><h2 className="display h-lg mb-10">{t('release.videos')}</h2><VideoGrid videos={r.videos} labels={{ play: t('common.watch'), close: t('nav.close') }} /></section>}
      {related.length > 0 && <section className="light section"><div className="wrap"><h2 className="display h-lg mb-10">{t('release.related')}</h2><div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-7 lg:grid-cols-4">{related.map((x) => <ReleaseCard key={x.id} r={x} t={t} />)}</div></div></section>}
      <JsonLd
        data={{
          '@context': 'https://schema.org', '@type': 'MusicAlbum', name: r.title, ...(r.titleTa && { alternateName: r.titleTa }), url: abs(`/releases/${r.slug}`), image: imgUrl(r.cover), datePublished: new Date(r.releaseDate).toISOString().slice(0, 10), inLanguage: r.language, genre: r.genre,
          byArtist: r.artists.map((a) => ({ '@type': 'MusicGroup', name: a.artist.name, url: abs(`/artists/${a.artist.slug}`) })), recordLabel: { '@id': abs('/#org') }, numTracks: r.tracks.length || undefined,
          track: r.tracks.map((k) => ({ '@type': 'MusicRecording', name: k.title, ...(k.duration && { duration: `PT${Math.floor(k.duration / 60)}M${k.duration % 60}S` }), ...(k.isrc && { isrcCode: k.isrc }) })), sameAs: links.map((l) => l.href),
        }}
      />
    </article>
  );
}
