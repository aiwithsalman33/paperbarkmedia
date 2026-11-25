'use client';

import { LazyMotion, MotionConfig } from 'motion/react';
import * as m from 'motion/react-m';

const features = () => import('./motion-features').then((x) => x.default);

/** Rises gently into view once. Follows the visitor's reduced-motion setting. */
export function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion="user">
        <m.div className={className} initial={{ y: 36 }} whileInView={{ y: 0 }} viewport={{ once: true, margin: '0px 0px -8% 0px' }} transition={{ duration: 0.8, delay, ease: [0.2, 0.7, 0.2, 1] }}>
          {children}
        </m.div>
      </MotionConfig>
    </LazyMotion>
  );
}
