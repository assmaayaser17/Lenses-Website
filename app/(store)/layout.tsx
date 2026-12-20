import { Suspense } from 'react';
import { CartProvider } from '@/components/store/CartProvider';
import { AnnouncementBar } from '@/components/store/Footer';
import { StoreHeader } from '@/components/store/Header';
import { NavTracker } from '@/components/store/NavHistory';

// Catalog content is edited from the admin panel, so never cache pages at build time.
export const dynamic = 'force-dynamic';

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <AnnouncementBar />
      <Suspense fallback={<div className="h-20 md:h-24 border-b border-outline-variant" />}>
        <StoreHeader />
      </Suspense>
      <NavTracker />
      {children}
    </CartProvider>
  );
}
