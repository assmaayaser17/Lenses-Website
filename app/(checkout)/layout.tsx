import Link from 'next/link';
import { Brand } from '@/components/store/Header';
import { CartProvider } from '@/components/store/CartProvider';
import { Icon } from '@/components/ui/Icon';

export const dynamic = 'force-dynamic';

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <header className="bg-surface border-b border-outline-variant">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 h-20 md:h-24 flex items-center justify-between gap-4">
          <Link href="/cart" className="inline-flex items-center gap-1.5 text-label-lg uppercase tracking-wider text-on-surface hover:text-primary">
            <Icon name="arrow_back" className="text-body-lg" />
            <span className="hidden sm:inline">Back to Bag</span>
          </Link>
          <Brand />
          <div className="inline-flex items-center gap-1.5 text-body-sm text-on-surface-variant">
            <Icon name="lock" className="text-body-lg text-primary" />
            <span className="hidden sm:inline">Secure Checkout</span>
          </div>
        </div>
      </header>
      {children}
    </CartProvider>
  );
}
