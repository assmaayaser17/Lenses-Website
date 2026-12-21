'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { calcShipping, fmtEGP, SHIPPING_ZONES } from '@/lib/config';
import { orderMessage, whatsappLink } from '@/lib/whatsapp';
import { useCart } from './CartProvider';

const ZONE_KEY = 'shama_zone';

export function CartView() {
  const { ready, items, setQty, removeItem, subtotal, clear } = useCart();
  const [zone, setZone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // The saved order and its WhatsApp link, shown after sending.
  const [done, setDone] = useState<{ number: string; link: string | null } | null>(null);

  useEffect(() => {
    try {
      setZone(localStorage.getItem(ZONE_KEY) ?? '');
    } catch {}
  }, []);
  const pickZone = (z: string) => {
    setZone(z);
    setError('');
    try {
      localStorage.setItem(ZONE_KEY, z);
    } catch {}
  };

  const blocked = items.some((i) => i.unavailable);
  const shipping = zone ? calcShipping(zone) : 0;
  const total = subtotal + shipping;

  async function send() {
    if (!zone) return setError('Please choose your delivery region first.');
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zone, items: items.filter((i) => !i.unavailable).map((i) => ({ variantId: i.variantId, qty: i.qty })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(data.error ?? 'Could not send your order. Please try again.');
      // The order is saved with the prices from our database; hand it to WhatsApp with everything written out.
      const link = whatsappLink(orderMessage(data));
      setDone({ number: data.number, link });
      clear();
      if (link) window.location.href = link;
    } catch {
      setError('Network error — please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <main className="flex-1 max-w-[1100px] w-full mx-auto px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-lg mx-auto border border-outline-variant bg-surface-container-lowest p-8 md:p-10 rounded-sm text-center flex flex-col items-center gap-4">
          <Icon name="check_circle" className="text-display-lg text-primary" />
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Almost done!</h1>
          <p className="text-label-lg uppercase tracking-wider text-primary tabular-nums">Order {done.number}</p>
          <p className="text-body-md text-on-surface-variant">
            WhatsApp should open with your order written out — just press <strong>Send</strong> so we receive it. We&apos;ll confirm your order, address
            and payment with you in the chat. If WhatsApp didn&apos;t open, tap the button below.
          </p>
          {done.link && (
            <a
              href={done.link}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 bg-[#25D366] text-white rounded-sm text-label-lg uppercase tracking-wider hover:brightness-95"
            >
              <Icon name="chat" className="text-body-lg" />
              Send Order on WhatsApp
            </a>
          )}
          <Link href="/" className="mt-2 text-label-lg uppercase tracking-wider text-primary border-b border-primary pb-0.5">
            Back to Homepage
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-8 py-8 md:py-12">
      <div className="border-b border-outline-variant pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-label-md uppercase tracking-widest text-primary mb-2">Your Selection</p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Your Bag</h1>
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
              <p className="font-headline text-headline-sm text-on-surface mb-2">Your bag is empty</p>
              <p className="text-body-md text-on-surface-variant mb-6">Add the shades you love, then send the whole order to us on WhatsApp in one message.</p>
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

          <label className="flex flex-col gap-1.5">
            <span className="text-label-md text-on-surface">Delivery Region</span>
            <select
              value={zone}
              onChange={(e) => pickZone(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md text-on-surface"
            >
              <option value="">Choose your region…</option>
              {SHIPPING_ZONES.map((z) => (
                <option key={z.value} value={z.value}>
                  {z.value} — {fmtEGP(z.fee)}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col gap-3 text-body-md">
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">Subtotal</span>
              <span className="text-on-surface tabular-nums">{fmtEGP(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">Delivery{zone ? ` (${zone})` : ''}</span>
              <span className="text-on-surface tabular-nums">{zone && items.length ? fmtEGP(shipping) : '—'}</span>
            </div>
          </div>

          <div className="border-t border-outline-variant pt-4 flex items-center justify-between">
            <span className="text-title-md text-on-surface">Total</span>
            <span className="font-headline text-headline-sm text-on-surface tabular-nums">{fmtEGP(items.length ? total : 0)}</span>
          </div>

          {error && (
            <p role="alert" className="text-body-sm text-error">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={send}
            disabled={busy || !ready || items.length === 0 || blocked}
            className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-primary text-on-primary rounded-sm border border-primary hover:bg-charcoal hover:border-charcoal transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-primary disabled:hover:border-primary"
          >
            <Icon name="chat" className="text-body-lg" />
            <span className="text-label-lg uppercase tracking-wider">{busy ? 'Preparing your order…' : 'Send Order on WhatsApp'}</span>
          </button>

          <p className="text-body-sm text-on-surface-variant text-center">
            WhatsApp opens with your whole order written out. We confirm it with you there and arrange your address and payment.
          </p>
        </aside>
      </div>
    </main>
  );
}
