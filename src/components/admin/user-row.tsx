'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { createResetLink, deleteUser, updateUser, type FormState } from '@/lib/actions/account';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Confirm } from './confirm';

type U = { id: string; name: string; email: string; role: 'ADMIN' | 'EDITOR'; active: boolean; pending: boolean; last: string };

export function UserRow({ user, self }: { user: U; self: boolean }) {
  const router = useRouter();
  const [link, setLink] = useState('');
  const [, start] = useTransition();
  const run = (fn: () => Promise<FormState>) =>
    start(async () => {
      const r = await fn();
      if (r?.error) toast.error(r.error);
      else if (r?.done) toast.success(r.done);
      if (r?.link) setLink(r.link);
      router.refresh();
    });
  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-48 flex-1">
          <p className="font-bold">{user.name} {self && <Badge>You</Badge>} {user.pending && <Badge tone="amber">Invited</Badge>}</p>
          <p className="text-sm text-a-muted">{user.email}. {user.last}</p>
        </div>
        <Select className="w-28" value={user.role} disabled={self} aria-label={`Role for ${user.name}`} onChange={(e) => run(() => updateUser(user.id, { role: e.target.value as U['role'] }))}>
          <option value="ADMIN">Admin</option>
          <option value="EDITOR">Editor</option>
        </Select>
        <Switch checked={user.active} disabled={self} aria-label={`${user.name} can sign in`} onCheckedChange={(v) => run(() => updateUser(user.id, { active: v }))} />
        <Button variant="outline" size="sm" onClick={() => run(() => createResetLink(user.id))}>Password link</Button>
        {!self && <Confirm title={`Delete ${user.name}?`} text="They lose access straight away. Their past changes stay in the audit log." action="Delete" onConfirm={() => run(() => deleteUser(user.id))}><Button variant="danger" size="sm">Delete</Button></Confirm>}
      </div>
      {link && <Input readOnly value={link} aria-label="Password link" className="font-mono text-xs" onFocus={(e) => e.target.select()} />}
    </li>
  );
}
