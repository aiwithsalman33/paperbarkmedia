'use client';

import * as D from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

export function DialogContent({ title, description, className, children }: { title: string; description?: string; className?: string; children: React.ReactNode }) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-black/50" />
      <D.Content className={cn('admin fixed top-1/2 left-1/2 z-50 flex max-h-[90dvh] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white shadow-2xl', className)} {...(!description && { 'aria-describedby': undefined })}>
        <div className="flex items-start justify-between gap-4 border-b border-a-line px-5 py-4">
          <div>
            <D.Title className="text-lg font-bold">{title}</D.Title>
            {description && <D.Description className="mt-1 text-sm text-a-muted">{description}</D.Description>}
          </div>
          <D.Close className="-mr-1 cursor-pointer rounded-lg p-1.5 hover:bg-black/5" aria-label="Close">
            <X className="size-5" />
          </D.Close>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </D.Content>
    </D.Portal>
  );
}
