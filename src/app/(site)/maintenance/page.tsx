import type { Metadata } from 'next';
import { getSettings } from '@/lib/data';

export async function generateMetadata(): Promise<Metadata> {
  const { general } = await getSettings();
  return { title: general.maintenanceTitle || general.siteName, robots: { index: false } };
}

// The site layout shows the holding message itself while maintenance mode is on.
export default function MaintenancePage() {
  return null;
}
