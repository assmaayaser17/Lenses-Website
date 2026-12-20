import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Lenses Shama — Luxury Colored Contact Lenses Egypt',
  description:
    'Explore beautiful colored contact lens shades photographed on real eyes. Order on WhatsApp, delivery across Egypt. @lenses_shama',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Alata&family=Playfair:ital,opsz,wght@0,5..1200,400..700;1,5..1200,400..600&family=Spline+Sans+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-surface text-on-surface font-body antialiased min-h-screen flex flex-col">{children}</body>
    </html>
  );
}
