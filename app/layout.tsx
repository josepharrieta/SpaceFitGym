import type { Metadata } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-inter', display: 'swap' });
const sg = Space_Grotesk({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-sg', display: 'swap' });

export const metadata: Metadata = { title: 'SpaceFit Gym · Sistema de control' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${sg.variable}`}>
      <body>
        <div className="sf-root">
          <div className="sf-bg" aria-hidden="true">
            <div className="blob" style={{ width: 620, height: 620, left: -160, top: -180, background: 'rgba(23,182,212,.30)' }} />
            <div className="blob" style={{ width: 560, height: 560, right: -140, top: '12%', background: 'rgba(100,116,139,.38)', animationDelay: '-7s' }} />
            <div className="blob" style={{ width: 700, height: 700, left: '28%', bottom: -320, background: 'rgba(29,78,216,.26)', animationDelay: '-13s' }} />
            <div className="blob" style={{ width: 380, height: 380, left: '44%', top: '22%', background: 'rgba(203,213,225,.07)', animationDelay: '-4s' }} />
          </div>
          {children}
        </div>
      </body>
    </html>
  );
}
