import type { Metadata } from 'next';
import { CartView } from '@/components/store/CartView';
import { CompactFooter } from '@/components/store/Footer';

export const metadata: Metadata = { title: 'Shopping Bag — Lenses Shama' };

export default function CartPage() {
  return (
    <>
      <CartView />
      <CompactFooter />
    </>
  );
}
