'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

export type Slide = { id: string; image: string; kicker?: string; title: string; titleTa?: string | null; text?: string | null; primary?: { label: string; href: string }; secondary?: { label: string; href: string } };
type L = { pause: string; play: string; slide: string; region: string };

const SECONDS = 7;

/** Full-screen photography. Only the first picture loads at once; the rest follow when the page is idle. */
export function HeroSlider({ slides, video, labels: l }: { slides: Slide[]; video?: string; labels: L }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(slides.length > 1);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 2500);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(false);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!playing || slides.length < 2) return;
    const t = setTimeout(() => setAt((n) => (n + 1) % slides.length), SECONDS * 1000);
    return () => clearTimeout(t);
  }, [at, playing, slides.length]);

  return (
    <section aria-roledescription="carousel" aria-label={l.region} className="relative h-[calc(100svh-4rem)] max-h-[68rem] min-h-[34rem] sm:h-[calc(100svh-2.4rem)] overflow-hidden bg-ink">
      {slides.map((s, i) => {
        const on = i === at;
        const H = i === 0 ? 'h1' : 'h2';
        return (
          <div key={s.id} className="slide absolute inset-0" data-on={on} role="group" aria-roledescription="slide" aria-label={`${l.slide} ${i + 1} / ${slides.length}`} aria-hidden={!on || undefined}>
            {(i === 0 || ready) && s.image && <Image src={s.image} alt="" fill sizes="100vw" quality={75} {...(i === 0 ? { preload: true, fetchPriority: 'high' as const } : {})} className="object-cover" />}
            {i === 0 && video && <video src={video} autoPlay muted loop playsInline preload="none" aria-hidden className="absolute inset-0 hidden size-full object-cover motion-safe:md:block" />}
            <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/25 to-ink/55" />
            <div className="wrap absolute inset-x-0 bottom-0 pb-28 sm:pb-32">
              {s.kicker && <p className="mb-5 font-semibold">{s.kicker}</p>}
              <H className="display h-xl max-w-[14ch]">{s.title}</H>
              {s.titleTa && <p lang="ta" className="display mt-3 text-xl sm:text-3xl">{s.titleTa}</p>}
              {s.text && <p className="mt-5 max-w-xl text-lg sm:text-xl">{s.text}</p>}
              <div className="mt-8 flex flex-wrap gap-3">
                {s.primary && <Link href={s.primary.href} className="btn btn-accent">{s.primary.label} <ArrowRight className="size-5" aria-hidden /></Link>}
                {s.secondary && <Link href={s.secondary.href} className="btn btn-line">{s.secondary.label}</Link>}
              </div>
            </div>
          </div>
        );
      })}
      {slides.length > 1 && (
        <div className="wrap absolute inset-x-0 bottom-8 flex items-center gap-4">
          <button type="button" className="icon-btn size-11" onClick={() => setPlaying(!playing)} aria-label={playing ? l.pause : l.play}>{playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}</button>
          <div className="flex flex-1 gap-2 sm:max-w-md">
            {slides.map((s, i) => (
              <button key={s.id} type="button" onClick={() => setAt(i)} aria-label={`${l.slide} ${i + 1}: ${s.title}`} aria-current={i === at || undefined} className="flex h-8 flex-1 cursor-pointer items-center">
                <span className="h-0.5 w-full overflow-hidden bg-paper/35">
                  <span className={cn('block h-full origin-left bg-paper', i < at ? 'scale-x-100' : i > at ? 'scale-x-0' : playing ? '' : '')} style={i === at && playing ? { animation: `fill ${SECONDS}s linear` } : undefined} />
                </span>
              </button>
            ))}
          </div>
          <style>{'@keyframes fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}'}</style>
        </div>
      )}
    </section>
  );
}
