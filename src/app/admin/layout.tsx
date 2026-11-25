import type { Metadata } from 'next';
import { Toaster } from 'sonner';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin min-h-dvh">
      {children}
      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}
