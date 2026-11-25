import * as React from 'react';
import { cn } from '@/lib/utils';

const base = 'w-full rounded-lg border border-a-line bg-white px-3 text-[15px] text-a-ink placeholder:text-a-muted/70 aria-invalid:border-red-600 disabled:bg-a-bg disabled:text-a-muted';

export const Input = ({ className, ...p }: React.ComponentProps<'input'>) => <input className={cn(base, 'h-10', className)} {...p} />;
export const Textarea = ({ className, ...p }: React.ComponentProps<'textarea'>) => <textarea className={cn(base, 'min-h-24 py-2 leading-relaxed', className)} {...p} />;
export const Select = ({ className, ...p }: React.ComponentProps<'select'>) => <select className={cn(base, 'h-10 cursor-pointer', className)} {...p} />;
export const Label = ({ className, ...p }: React.ComponentProps<'label'>) => <label className={cn('mb-1.5 block text-sm font-semibold text-a-ink', className)} {...p} />;
