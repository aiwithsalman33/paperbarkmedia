import { AdminShell } from '@/components/admin/shell';
import { requireUser } from '@/lib/auth';
import { getSettings } from '@/lib/data';
import { db } from '@/lib/db';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [{ general }, a, b] = await Promise.all([getSettings(), db.contactSubmission.count({ where: { inbox: 'NEW' } }), db.trackSubmission.count({ where: { inbox: 'NEW' } })]);
  return <AdminShell user={{ name: user.name, role: user.role }} unread={a + b} siteName={general.siteName}>{children}</AdminShell>;
}
