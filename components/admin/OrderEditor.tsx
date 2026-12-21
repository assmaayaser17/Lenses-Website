'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { Icon } from '@/components/ui/Icon';
import { removeOrder, saveOrder } from '@/lib/actions/admin';
import { calcShipping, fmtEGP, SHIPPING_ZONES, STOCK_STATUSES, type OrderStatus } from '@/lib/config';
import type { OrderableVariant } from '@/lib/queries';
import { ConfirmDelete } from './ui';

type Line = { variantId: number; name: string; brand: string; shade: string; image: string; price: number; qty: number };

export type EditableOrder = {
  id: number;
  number: string;
  status: OrderStatus;
  zone: string;
  customerName: string;
  phone: string;
  address: string;
  notes: string;
  lines: Line[];
};

const field = 'w-full px-3.5 py-2 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md text-on-surface';

/** Create an order by hand, or complete a website order with what the customer said on WhatsApp. */
export function OrderEditor({ order, variants }: { order?: EditableOrder; variants: OrderableVariant[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [lines, setLines] = useState<Line[]>(order?.lines ?? []);
  const [zone, setZone] = useState(order?.zone ?? '');
  const [customerName, setName] = useState(order?.customerName ?? '');
  const [phone, setPhone] = useState(order?.phone ?? '');
  const [address, setAddress] = useState(order?.address ?? '');
  const [notes, setNotes] = useState(order?.notes ?? '');
  const [pick, setPick] = useState('');
  const [msg, setMsg] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const byBrand = useMemo(() => {
    const m = new Map<string, OrderableVariant[]>();
    for (const v of variants) m.set(v.brand || 'Other', [...(m.get(v.brand || 'Other') ?? []), v]);
    return [...m];
  }, [variants]);

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const shipping = zone ? calcShipping(zone) : 0;
  const holdsStock = order ? STOCK_STATUSES.includes(order.status) : false;

  const addLine = () => {
    const v = variants.find((x) => x.id === Number(pick));
    if (!v) return;
    setLines((ls) =>
      ls.some((l) => l.variantId === v.id)
        ? ls.map((l) => (l.variantId === v.id ? { ...l, qty: l.qty + 1 } : l))
        : [...ls, { variantId: v.id, name: v.name, brand: v.brand, shade: v.shade, image: v.image, price: v.price, qty: 1 }],
    );
    setPick('');
  };
  const update = (id: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.variantId === id ? { ...l, ...patch } : l)));

  const save = () =>
    start(async () => {
      setMsg(null);
      const res = await saveOrder({
        id: order?.id,
        zone: zone as never,
        customerName,
        phone,
        address,
        notes,
        items: lines.map((l) => ({ variantId: l.variantId, qty: l.qty, price: l.price })),
      });
      if (!res.ok) return setMsg({ text: res.error, tone: 'error' });
      if (!order) router.push(`/admin/orders/${res.id}`);
      else {
        setMsg({ text: 'Order saved.', tone: 'ok' });
        router.refresh();
      }
    });

  return (
    <div className="flex flex-col gap-6">
      {/* Items */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-sm p-6 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm border-b border-outline-variant pb-3">Items</h2>
        {lines.length === 0 && <p className="text-body-md text-on-surface-variant">No items yet — add the products the customer asked for below.</p>}
        <div className="divide-y divide-outline-variant">
          {lines.map((l) => (
            <div key={l.variantId} className="py-3 flex flex-wrap items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.image} alt="" className="w-12 h-12 object-cover rounded-sm border border-outline-variant" />
              <div className="flex-1 min-w-[160px]">
                <p className="text-body-md">{l.name}</p>
                <p className="text-body-sm text-on-surface-variant">{[l.brand, l.shade !== l.name ? l.shade : ''].filter(Boolean).join(' • ')}</p>
              </div>
              <label className="flex items-center gap-1.5 text-body-sm text-on-surface-variant">
                Qty
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={l.qty}
                  onChange={(e) => update(l.variantId, { qty: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })}
                  className={`${field} w-16 tabular-nums`}
                />
              </label>
              <label className="flex items-center gap-1.5 text-body-sm text-on-surface-variant">
                Price
                <input
                  type="number"
                  min={0}
                  value={l.price}
                  onChange={(e) => update(l.variantId, { price: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
                  className={`${field} w-24 tabular-nums`}
                />
              </label>
              <span className="w-24 text-right tabular-nums">{fmtEGP(l.price * l.qty)}</span>
              <button type="button" aria-label={`Remove ${l.name}`} onClick={() => setLines((ls) => ls.filter((x) => x.variantId !== l.variantId))} className="text-on-surface-variant hover:text-error p-1">
                <Icon name="delete_outline" className="text-title-md" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-2 border-t border-outline-variant pt-4">
          <select value={pick} onChange={(e) => setPick(e.target.value)} className={field}>
            <option value="">Choose a product &amp; shade to add…</option>
            {byBrand.map(([brand, vs]) => (
              <optgroup key={brand} label={brand}>
                {vs.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.shade && v.shade !== v.name ? `${v.name} — ${v.shade}` : v.name} · {fmtEGP(v.price)} · {v.stock} in stock
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <button type="button" disabled={!pick} onClick={addLine} className="px-4 py-2 bg-surface-container text-on-primary-container border border-outline rounded-sm text-label-md uppercase whitespace-nowrap disabled:opacity-50">
            Add Item
          </button>
        </div>
        <dl className="border-t border-outline-variant pt-3 text-body-md flex flex-col gap-1">
          <div className="flex justify-between"><dt className="text-on-surface-variant">Subtotal</dt><dd className="tabular-nums">{fmtEGP(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-on-surface-variant">Delivery{zone ? ` (${zone})` : ''}</dt><dd className="tabular-nums">{zone ? fmtEGP(shipping) : '—'}</dd></div>
          <div className="flex justify-between font-headline text-headline-sm"><dt>Total</dt><dd className="tabular-nums">{fmtEGP(subtotal + shipping)}</dd></div>
        </dl>
      </section>

      {/* Customer */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-sm p-6 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm border-b border-outline-variant pb-3">Customer &amp; Delivery</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">Name</span>
            <input value={customerName} onChange={(e) => setName(e.target.value)} className={field} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">Phone / WhatsApp</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" className={field} />
          </label>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">Delivery Region *</span>
          <select value={zone} onChange={(e) => setZone(e.target.value)} className={field}>
            <option value="">Choose…</option>
            {SHIPPING_ZONES.map((z) => (
              <option key={z.value} value={z.value}>
                {z.value} — {fmtEGP(z.fee)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">Address</span>
          <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={2} className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">Notes</span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Payment method, delivery time, anything agreed in the chat…" className={field} />
        </label>
      </section>

      {holdsStock && (
        <p className="text-body-sm text-on-surface-variant">This order is {order!.status}, so its items are taken out of stock. Changing items here updates the stock too.</p>
      )}
      {msg && <p role="status" className={`text-body-md ${msg.tone === 'error' ? 'text-error' : 'text-success'}`}>{msg.text}</p>}

      <div className="flex flex-wrap justify-between gap-3">
        {order ? (
          <button type="button" onClick={() => setDeleting(true)} className="px-4 py-2 border border-error text-error rounded-sm text-label-md uppercase">
            Delete Order
          </button>
        ) : (
          <span />
        )}
        <button type="button" disabled={pending} onClick={save} className="px-6 py-2.5 bg-primary text-on-primary rounded-sm text-label-md uppercase disabled:opacity-60">
          {pending ? 'Saving…' : order ? 'Save Changes' : 'Create Order'}
        </button>
      </div>

      {order && (
        <ConfirmDelete
          icon
          open={deleting}
          busy={pending}
          title={`Delete order ${order.number}?`}
          message={holdsStock ? 'The order will be removed and its items put back in stock.' : 'The order will be removed. Stock is not affected.'}
          onCancel={() => setDeleting(false)}
          onConfirm={() =>
            start(async () => {
              const res = await removeOrder(order.id);
              if (!res.ok) return setMsg({ text: res.error, tone: 'error' });
              router.push('/admin/orders');
            })
          }
        />
      )}
    </div>
  );
}
