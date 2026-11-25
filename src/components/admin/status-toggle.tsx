'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { setStatus } from '@/lib/actions/content';
import { Button } from '@/components/ui/button';

export function StatusToggle({ resourceKey, id, status, name }: { resourceKey: string; id: string; status: string; name: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const next = status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
  return (
    <Button variant="outline" size="sm" disabled={pending} aria-label={`${next === 'PUBLISHED' ? 'Publish' : 'Unpublish'} ${name}`} onClick={() => start(async () => { const r = await setStatus(resourceKey, id, next); toast[r.ok ? 'success' : 'error'](r.message); router.refresh(); })}>
      {next === 'PUBLISHED' ? 'Publish' : 'Unpublish'}
    </Button>
  );
}
