'use client';

import * as S from '@radix-ui/react-switch';

export const Switch = (p: React.ComponentProps<typeof S.Root>) => (
  <S.Root {...p} className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full bg-stone-400 transition-colors data-[state=checked]:bg-green-700">
    <S.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
  </S.Root>
);
