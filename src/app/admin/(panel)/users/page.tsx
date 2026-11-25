import { AuthForm } from '@/components/admin/auth-form';
import { UserRow } from '@/components/admin/user-row';
import { Card } from '@/components/ui/card';
import { inviteUser } from '@/lib/actions/account';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatDateTime } from '@/lib/utils';

export default async function UsersPage() {
  const me = await requireUser('ADMIN');
  const users = await db.user.findMany({ orderBy: { createdAt: 'asc' } });
  return (
    <>
      <h1 className="mb-1 text-2xl font-bold">Users</h1>
      <p className="mb-5 text-a-muted">Admins manage everything. Editors manage content only: no settings, users, inbox or audit log.</p>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="h-fit">
          <ul className="divide-y divide-a-line">
            {users.map((u) => <UserRow key={u.id} self={u.id === me.id} user={{ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active, pending: !u.passwordHash, last: u.lastLoginAt ? `Last sign-in ${formatDateTime(u.lastLoginAt)}` : 'Never signed in' }} />)}
          </ul>
        </Card>
        <Card className="h-fit p-5">
          <h2 className="mb-4 font-bold">Invite someone</h2>
          <AuthForm action={inviteUser} submit="Send invitation" fields={[{ name: 'name', label: 'Name' }, { name: 'email', label: 'Email', type: 'email' }, { name: 'role', label: 'Role', options: [{ value: 'EDITOR', label: 'Editor' }, { value: 'ADMIN', label: 'Admin' }] }]} />
        </Card>
      </div>
    </>
  );
}
