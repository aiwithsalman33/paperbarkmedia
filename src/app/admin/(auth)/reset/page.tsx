import Link from 'next/link';
import { AuthForm } from '@/components/admin/auth-form';
import { resetPassword } from '@/lib/actions/account';

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = '' } = await searchParams;
  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">Choose a password</h1>
      <p className="mb-6 text-sm text-a-muted">At least 12 characters. A few unrelated words work well.</p>
      <AuthForm action={resetPassword} submit="Save password" hideWhenDone hidden={{ token }} fields={[{ name: 'password', label: 'New password', type: 'password', autoComplete: 'new-password' }, { name: 'confirm', label: 'New password again', type: 'password', autoComplete: 'new-password' }]} />
      <Link href="/admin/login" className="mt-4 inline-block text-sm underline underline-offset-4">Go to sign in</Link>
    </>
  );
}
