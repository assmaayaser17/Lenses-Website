'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { CITIES, fmtEGP } from '@/lib/config';
import { orderMessage, whatsappLink } from '@/lib/whatsapp';
import { useCart } from './CartProvider';

const input =
  'w-full px-3.5 py-2.5 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md text-on-surface placeholder:text-on-surface-variant';

export function CheckoutView() {
  const { ready, items, subtotal, shipping, total, clear } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  // The placed order and its WhatsApp link (null while the shop's number isn't set).
  const [done, setDone] = useState<{ number: string; link: string | null } | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const customer = {
      name: String(fd.get('name') ?? ''),
      phone: String(fd.get('phone') ?? ''),
      city: String(fd.get('city') ?? ''),
      district: String(fd.get('district') ?? ''),
      address: String(fd.get('address') ?? ''),
    };
    const lines = items.filter((i) => !i.unavailable);
    setBusy(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...customer,
          payment: 'whatsapp',
          items: lines.map((i) => ({ variantId: i.variantId, qty: i.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({ message: data.error ?? 'Could not place your order.', field: data.field });
        return;
      }
      // The order is saved (and stock reserved); now hand it to WhatsApp with everything filled in.
      const link = whatsappLink(orderMessage(data, lines, customer));
      setDone({ number: data.number, link });
      clear();
      if (link) window.location.href = link;
    } catch {
      setError({ message: 'Network error — please check your connection and try again.' });
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <main className="flex-1 max-w-[1100px] w-full mx-auto px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-lg mx-auto border border-outline-variant bg-surface-container-lowest p-8 md:p-10 rounded-sm text-center flex flex-col items-center gap-4">
          <Icon name="check_circle" className="text-display-lg text-primary" />
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">{done.link ? 'Almost done!' : 'Order Received'}</h2>
          <p className="text-label-lg uppercase tracking-wider text-primary tabular-nums">Order {done.number}</p>
          {done.link ? (
            <>
              <p className="text-body-md text-on-surface-variant">
                WhatsApp should open with your order ready — just press <strong>Send</strong> so we receive it. If it didn&apos;t open, tap the button below.
              </p>
              <a
                href={done.link}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 bg-[#25D366] text-white rounded-sm text-label-lg uppercase tracking-wider hover:brightness-95"
              >
                <Icon name="chat" className="text-body-lg" />
                Send Order on WhatsApp
              </a>
            </>
          ) : (
            <p className="text-body-md text-on-surface-variant">
              We&apos;ve received your order and will contact you on WhatsApp at the number you entered to confirm it.
            </p>
          )}
          <Link href="/" className="mt-2 text-label-lg uppercase tracking-wider text-primary border-b border-primary pb-0.5">
            Back to Homepage
          </Link>
        </div>
      </main>
    );
  }

  const empty = ready && items.length === 0;

  return (
    <main className="flex-1 max-w-[1100px] w-full mx-auto px-4 md:px-8 py-8 md:py-12">
      {empty ? (
        <div className="max-w-lg mx-auto border border-outline-variant bg-surface-container-lowest p-10 text-center rounded-sm">
          <p className="font-headline text-headline-sm text-on-surface mb-2">Your shopping bag is empty</p>
          <p className="text-body-md text-on-surface-variant mb-6">Add a shade to your bag before checking out.</p>
          <Link href="/shop" className="inline-flex items-center justify-center px-6 py-3 bg-primary text-on-primary rounded-sm text-label-lg uppercase tracking-wider">
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <form onSubmit={submit} className="lg:col-span-7 flex flex-col gap-8">
            <div>
              <p className="text-label-md uppercase tracking-widest text-primary mb-2">Egypt Delivery</p>
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Checkout</h1>
            </div>

            <section className="border border-outline-variant bg-surface-container-lowest p-6 rounded-sm flex flex-col gap-5">
              <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-3">1. Delivery Information</h2>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-on-surface">Full Name</span>
                <input name="name" type="text" required autoComplete="name" placeholder="Nourhan El-Masry" className={input} />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-on-surface">Egyptian Mobile Number</span>
                <input name="phone" type="tel" required inputMode="tel" autoComplete="tel" placeholder="+20 100 555 0192" className={input} />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-on-surface">City / Governorate</span>
                  <select name="city" defaultValue="Cairo" className={input}>
                    {CITIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-on-surface">District / Area</span>
                  <input name="district" type="text" required placeholder="Zamalek / New Cairo / Maadi" className={input} />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-on-surface">Full Street Address &amp; Apartment</span>
                <input name="address" type="text" required autoComplete="street-address" placeholder="14 Brazil St, Building 3, Floor 4, Apt 12" className={input} />
              </label>
            </section>

            <section className="border border-outline-variant bg-surface-container-lowest p-5 rounded-sm flex items-start gap-3">
              <Icon name="chat" className="text-headline-sm text-primary shrink-0" />
              <div className="flex flex-col gap-1">
                <h2 className="text-title-md text-on-surface">2. Confirm on WhatsApp</h2>
                <p className="text-body-sm text-on-surface-variant">
                  When you tap the button below, WhatsApp opens with your order ready to send — every lens, the total and your delivery details. We
                  confirm it with you there and arrange payment and delivery.
                </p>
              </div>
            </section>

            {error && (
              <p role="alert" className="border border-error text-error bg-surface-container-lowest px-4 py-3 rounded-sm text-body-md">
                {error.message}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !ready || items.some((i) => i.unavailable)}
              className="w-full inline-flex items-center justify-center gap-2.5 px-7 py-4 bg-primary text-on-primary rounded-sm border border-primary hover:bg-charcoal hover:border-charcoal transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Icon name="chat" className="text-body-lg" />
              <span className="text-label-lg uppercase tracking-wider">{busy ? 'Preparing your order…' : 'Send Order on WhatsApp'}</span>
            </button>
          </form>

          <aside className="lg:col-span-5 border border-outline-variant bg-surface-container-lowest p-6 rounded-sm flex flex-col gap-5">
            <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-3">Order Summary</h2>

            <div className="flex flex-col gap-4 border-b border-outline-variant pb-4">
              {items.map((i) => (
                <div key={i.variantId} className="flex items-center gap-3">
                  <div className="w-16 h-16 shrink-0 border border-outline-variant overflow-hidden bg-surface-container-low">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={i.img} alt={i.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1">
                    <p className="text-title-md text-on-surface">{i.name}</p>
                    <p className="text-body-sm text-on-surface-variant">
                      {[i.brand, i.shade !== i.name ? i.shade : ''].filter(Boolean).join(' • ')} × {i.qty}
                    </p>
                    {i.unavailable && <p className="text-body-sm text-error">No longer available — remove it from your bag.</p>}
                  </div>
                  <span className="text-body-md text-on-surface tabular-nums">{fmtEGP(i.price * i.qty)}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2.5 text-body-md">
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">Subtotal</span>
                <span className="text-on-surface tabular-nums">{fmtEGP(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">Delivery</span>
                <span className={`${shipping === 0 ? 'text-success' : 'text-on-surface'} tabular-nums`}>{shipping === 0 ? 'Complimentary' : fmtEGP(shipping)}</span>
              </div>
            </div>

            <div className="border-t border-outline-variant pt-4 flex items-center justify-between">
              <span className="text-title-md text-on-surface">Total Due</span>
              <span className="font-headline text-headline-sm text-on-surface tabular-nums">{fmtEGP(total)}</span>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
