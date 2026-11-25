import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/admin/auth-form';
import { login } from '@/lib/actions/account';
import { getUser } from '@/lib/auth';

export default async function LoginPage() {
  if (await getUser()) redirect('/admin');
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Sign in</h1>
      <AuthForm action={login} submit="Sign in" fields={[{ name: 'email', label: 'Email', type: 'email', autoComplete: 'username' }, { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' }]} />
      <Link href="/admin/forgot" className="mt-4 inline-block text-sm underline underline-offset-4">Forgot your password?</Link>
    </>
  );
}
