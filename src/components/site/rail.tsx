'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

/** Horizontal shelf: swipe on phones, arrows on computers. Plain scrolling underneath, so it always works. */
export function Rail({ heading, label, previous, next, children }: { heading: React.ReactNode; label: string; previous: string; next: string; children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });
  useEffect(() => {
    const el = ref.current!;
    const check = () => setEnds({ start: el.scrollLeft < 8, end: el.scrollLeft > el.scrollWidth - el.clientWidth - 8 });
    check();
    el.addEventListener('scroll', check, { passive: true });
    addEventListener('resize', check);
    return () => {
      el.removeEventListener('scroll', check);
      removeEventListener('resize', check);
    };
  }, []);
  const move = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <>
      <div className="wrap mb-9 flex items-end justify-between gap-6 sm:mb-12">
        {heading}
        <div className="hidden shrink-0 gap-2.5 sm:flex">
          <button type="button" className="icon-btn" aria-label={previous} disabled={ends.start} onClick={() => move(-1)}><ArrowLeft className="size-5" /></button>
          <button type="button" className="icon-btn" aria-label={next} disabled={ends.end} onClick={() => move(1)}><ArrowRight className="size-5" /></button>
        </div>
      </div>
      <ul ref={ref} className="rail" aria-label={label}>{children}</ul>
    </>
  );
}
