import Link from 'next/link';
import { AuthForm } from '@/components/admin/auth-form';
import { forgot } from '@/lib/actions/account';

export default function ForgotPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Reset your password</h1>
      <AuthForm action={forgot} submit="Send reset link" hideWhenDone fields={[{ name: 'email', label: 'Email', type: 'email', autoComplete: 'username' }]} />
      <Link href="/admin/login" className="mt-4 inline-block text-sm underline underline-offset-4">Back to sign in</Link>
    </>
  );
}
