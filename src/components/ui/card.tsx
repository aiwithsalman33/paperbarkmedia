import * as React from 'react';
import { cn } from '@/lib/utils';

export const Card = ({ className, ...p }: React.ComponentProps<'div'>) => <div className={cn('rounded-xl border border-a-line bg-white', className)} {...p} />;

const tones = { green: 'bg-green-100 text-green-900', amber: 'bg-amber-100 text-amber-900', grey: 'bg-stone-200 text-stone-800', red: 'bg-red-100 text-red-900' };
export const Badge = ({ tone = 'grey', children }: { tone?: keyof typeof tones; children: React.ReactNode }) => (
  <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', tones[tone])}>{children}</span>
);

export const StatusBadge = ({ status }: { status: string }) => <Badge tone={status === 'PUBLISHED' ? 'green' : 'amber'}>{status === 'PUBLISHED' ? 'Published' : 'Draft'}</Badge>;
