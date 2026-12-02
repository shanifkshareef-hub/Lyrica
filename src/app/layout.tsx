import type { Metadata, Viewport } from 'next';
import { Noto_Sans, Noto_Sans_Devanagari, Noto_Sans_Malayalam, Noto_Sans_Tamil } from 'next/font/google';
import Link from 'next/link';
import PadButton from '../components/PadButton';
import ServiceWorker from '../components/ServiceWorker';
import { applySavedScaleScript } from '../lib/lyrics-scale';
import '../styles/global.css';

// Fonts are downloaded at build time and served from this site, so they also work offline.
const notoSans = Noto_Sans({ subsets: ['latin'], variable: '--font-noto-sans', display: 'swap' });
const notoMalayalam = Noto_Sans_Malayalam({
  subsets: ['malayalam'],
  variable: '--font-noto-malayalam',
  display: 'swap',
  preload: false,
});
const notoTamil = Noto_Sans_Tamil({
  subsets: ['tamil'],
  variable: '--font-noto-tamil',
  display: 'swap',
  preload: false,
});
const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  variable: '--font-noto-devanagari',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  title: { default: 'Lyrica', template: '%s · Lyrica' },
  description: 'Song lyrics, organised by language.',
  icons: {
    icon: { url: '/favicon.svg', type: 'image/svg+xml' },
    apple: '/apple-touch-icon.png',
  },
  // Lets phones install the site as an app (Add to Home screen).
  manifest: '/manifest.webmanifest',
  appleWebApp: { title: 'Lyrica' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faf9fc' },
    { media: '(prefers-color-scheme: dark)', color: '#121019' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const fonts = [notoSans, notoMalayalam, notoTamil, notoDevanagari].map((font) => font.variable).join(' ');

  return (
    // suppressHydrationWarning: the script below sets the saved text size on <html> before React loads.
    // data-scroll-behavior: keeps smooth scrolling for the language chips, but not when changing pages.
    <html lang="en" className={fonts} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: applySavedScaleScript }} />
      </head>
      <body>
        <header className="site-header">
          <div className="container">
            <Link href="/" className="brand">
              <img src="/favicon.svg" alt="" width={28} height={28} />
              Lyrica
            </Link>
            <nav className="site-nav" aria-label="Main">
              <Link href="/setlists">Setlists</Link>
              <Link href="/pads">Pads</Link>
            </nav>
          </div>
        </header>
        <main className="container">{children}</main>
        <footer className="site-footer">
          <div className="container">© {new Date().getFullYear()} Lyrica</div>
        </footer>
        {/* In the layout, so the pad keeps playing and stays in reach on every page. */}
        <PadButton />
        <ServiceWorker />
      </body>
    </html>
  );
}
