import { getSettings } from '@/lib/data';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { general } = await getSettings();
  return (
    <main className="grid min-h-dvh place-items-center bg-ink p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8">
        <p className="mb-1 text-sm font-semibold text-a-muted">{general.siteName}</p>
        {children}
      </div>
    </main>
  );
}
