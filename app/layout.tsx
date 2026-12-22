import type { Metadata, Viewport } from 'next';
import '@fontsource/huninn/400.css';
import './globals.css';
import { Shell } from '@/components/Shell';
import { Provider } from '@/lib/store';

export const metadata: Metadata = {
  title: '日日有餘', description: '我的療癒系財務手帳', robots: { index: false, follow: false },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/icon-192.png' },
  appleWebApp: { capable: true, title: '日日有餘', statusBarStyle: 'default' },
};
export const viewport: Viewport = { themeColor: '#FFF9F0', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="zh-Hant"><body><Provider><Shell>{children}</Shell></Provider></body></html>;
}
