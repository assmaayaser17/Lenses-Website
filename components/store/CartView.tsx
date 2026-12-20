'use client';

import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { fmtEGP } from '@/lib/config';
import { useCart } from './CartProvider';

export function CartView() {
  const { ready, items, setQty, removeItem, subtotal, shipping, total } = useCart();
  const blocked = items.some((i) => i.unavailable);

  return (
    <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-8 py-8 md:py-12">
      <div className="border-b border-outline-variant pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-label-md uppercase tracking-widest text-primary mb-2">Your Selection</p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Shopping Bag</h1>
        </div>
        <Link
          href="/shop"
          className="text-label-lg uppercase tracking-wider text-on-surface hover:text-primary border-b border-charcoal pb-0.5 self-start sm:self-auto"
        >
          Continue Shopping
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-8 flex flex-col gap-4">
          {ready && items.length === 0 && (
            <div className="border border-outline-variant bg-surface-container-lowest p-10 text-center rounded-sm">
              <p className="font-headline text-headline-sm text-on-surface mb-2">Your shopping bag is empty</p>
              <p className="text-body-md text-on-surface-variant mb-6">Explore our collections to find your signature shade.</p>
              <Link href="/shop" className="inline-flex items-center justify-center px-6 py-3 bg-primary text-on-primary rounded-sm text-label-lg uppercase tracking-wider">
                Explore Collection
              </Link>
            </div>
          )}

          {items.map((item) => (
            <article key={item.variantId} className="border border-outline-variant bg-surface-container-lowest p-4 sm:p-5 rounded-sm flex gap-4 sm:gap-6 items-center">
              <Link href={`/product/${item.slug}`} className="w-24 h-28 sm:w-28 sm:h-32 shrink-0 overflow-hidden border border-outline-variant bg-surface-container-low">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.img} alt={`${item.name} ${item.shade}`} className="w-full h-full object-cover" />
              </Link>
              <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <p className="text-label-md uppercase text-on-surface-variant">{item.brand}</p>
                  <Link href={`/product/${item.slug}`} className="font-headline text-headline-sm text-on-surface hover:text-primary">
                    {item.name}
                  </Link>
                  {item.shade !== item.name && <p className="text-body-sm text-primary">Shade: {item.shade}</p>}
                  <p className="text-body-sm text-on-surface-variant tabular-nums">{fmtEGP(item.price)} each</p>
                  {item.unavailable && <p className="text-body-sm text-error">This shade is no longer available — please remove it.</p>}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5">
                  <div className="inline-flex items-center border border-outline-variant bg-surface rounded-sm">
                    <button type="button" aria-label="Decrease quantity" onClick={() => setQty(item.variantId, item.qty - 1)} className="w-9 h-9 flex items-center justify-center text-on-surface hover:bg-surface-container-low">
                      &minus;
                    </button>
                    <span className="w-9 text-center text-body-md tabular-nums">{item.qty}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={item.stock !== undefined && item.qty >= item.stock}
                      onClick={() => setQty(item.variantId, item.qty + 1)}
                      className="w-9 h-9 flex items-center justify-center text-on-surface hover:bg-surface-container-low disabled:opacity-40 disabled:hover:bg-transparent"
                    >
                      +
                    </button>
                  </div>
                  <p className="text-title-md text-on-surface tabular-nums min-w-[85px] text-right">{fmtEGP(item.price * item.qty)}</p>
                  <button type="button" aria-label={`Remove ${item.name}`} onClick={() => removeItem(item.variantId)} className="text-on-surface-variant hover:text-error p-1">
                    <Icon name="delete_outline" className="text-title-md" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-4 border border-outline-variant bg-surface-container-lowest p-6 rounded-sm flex flex-col gap-5">
          <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-4">Order Summary</h2>

          <div className="flex flex-col gap-3 text-body-md">
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">Subtotal</span>
              <span className="text-on-surface tabular-nums">{fmtEGP(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">Shipping (Cairo &amp; Giza)</span>
              <span className={`${shipping === 0 && items.length ? 'text-success' : 'text-on-surface'} tabular-nums`}>
                {!items.length ? '—' : shipping === 0 ? 'Complimentary' : fmtEGP(shipping)}
              </span>
            </div>
          </div>

          <div className="border-t border-outline-variant pt-4 flex items-center justify-between">
            <span className="text-title-md text-on-surface">Total</span>
            <span className="font-headline text-headline-sm text-on-surface tabular-nums">{fmtEGP(total)}</span>
          </div>

          {items.length === 0 || blocked ? (
            <span className="w-full inline-flex items-center justify-center px-6 py-3.5 bg-primary text-on-primary rounded-sm border border-primary opacity-50 cursor-not-allowed">
              <span className="text-label-lg uppercase tracking-wider">Checkout via WhatsApp</span>
            </span>
          ) : (
            <Link
              href="/checkout"
              className="w-full inline-flex items-center justify-center px-6 py-3.5 bg-primary text-on-primary rounded-sm border border-primary hover:bg-charcoal hover:border-charcoal transition-colors"
            >
              <span className="text-label-lg uppercase tracking-wider">Checkout via WhatsApp</span>
            </Link>
          )}

          <p className="text-body-sm text-on-surface-variant text-center">Next: add your delivery details, then send the order to us on WhatsApp.</p>
        </aside>
      </div>
    </main>
  );
}
