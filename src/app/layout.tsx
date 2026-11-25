import type { Metadata, Viewport } from 'next';
import { Anek_Tamil, Hanken_Grotesk, Noto_Sans_Tamil } from 'next/font/google';
import './globals.css';

const sans = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-hanken', display: 'swap' });
const displayTa = Anek_Tamil({ subsets: ['tamil'], weight: '500', variable: '--font-anek', display: 'swap', preload: false });
const bodyTa = Noto_Sans_Tamil({ subsets: ['tamil'], weight: '400', variable: '--font-noto-ta', display: 'swap', preload: false });

export const metadata: Metadata = { metadataBase: new URL(process.env.NEXTAUTH_URL || 'http://localhost:3000'), icons: { icon: '/brand/icon', apple: '/brand/icon' } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#05070D' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${displayTa.variable} ${bodyTa.variable}`}>
      <body>{children}</body>
    </html>
  );
}
