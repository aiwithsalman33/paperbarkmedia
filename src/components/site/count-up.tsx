'use client';

import { useEffect, useRef } from 'react';

const fmt = (n: number) => new Intl.NumberFormat('en-IN').format(Math.round(n));

/** The final number is in the HTML; the count only plays once, when it scrolls into view. */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        const start = performance.now();
        const step = (now: number) => {
          const p = Math.min(1, (now - start) / 1400);
          el.textContent = fmt(value * (1 - (1 - p) ** 4));
          if (p < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = fmt(value);
    };
  }, [value]);
  return <span ref={ref} className="tabular-nums">{fmt(value)}</span>;
}
