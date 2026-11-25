import { AuthForm } from '@/components/admin/auth-form';
import { Card } from '@/components/ui/card';
import { changePassword } from '@/lib/actions/account';
import { requireUser } from '@/lib/auth';

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <>
      <h1 className="mb-1 text-2xl font-bold">My account</h1>
      <p className="mb-5 text-a-muted">{user.name}, {user.email}</p>
      <Card className="max-w-md p-5">
        <h2 className="mb-4 font-bold">Change password</h2>
        <AuthForm action={changePassword} submit="Change password" fields={[{ name: 'current', label: 'Current password', type: 'password', autoComplete: 'current-password' }, { name: 'password', label: 'New password', type: 'password', autoComplete: 'new-password' }, { name: 'confirm', label: 'New password again', type: 'password', autoComplete: 'new-password' }]} />
      </Card>
    </>
  );
}
