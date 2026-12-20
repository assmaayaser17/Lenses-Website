'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { assignVariant, removeVariant, toggleVariant, updateVariant } from '@/lib/actions/admin';
import type { ProductCard, Shade, Variant } from '@/lib/queries';
import { Icon } from '@/components/ui/Icon';
import { AdminTopbar, btnPrimary } from './AdminTopbar';
import { ConfirmDelete, Modal, Toast } from './ui';

const input = 'px-2.5 py-1.5 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-sm';

function VariantCard({ v, onToast, onRemove }: { v: Variant; onToast: (t: { text: string; tone: 'ok' | 'error' }) => void; onRemove: () => void }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [sku, setSku] = useState(v.sku);
  const [stock, setStock] = useState(String(v.stock));

  const save = (patch: { sku?: string; stock?: number }) =>
    start(async () => {
      const res = await updateVariant({ id: v.id, ...patch });
      onToast(res.ok ? { text: `Saved ${v.shadeName}.`, tone: 'ok' } : { text: res.error, tone: 'error' });
      router.refresh();
    });

  return (
    <article className="bg-surface-container-lowest border border-outline-variant rounded-sm overflow-hidden flex flex-col">
      <div className="aspect-[4/3] bg-surface-container-low relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.image} alt={v.shadeName} className="w-full h-full object-cover" />
        <span
          className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-sm text-label-sm uppercase ${
            v.available ? 'bg-surface-container text-on-primary-container border border-outline' : 'bg-charcoal text-on-primary'
          }`}
        >
          {v.available ? 'Available' : 'Out of Stock'}
        </span>
      </div>
      <div className="p-5 flex flex-col gap-3 flex-1">
        <h3 className="font-headline text-headline-sm text-on-surface">{v.shadeName}</h3>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-label-sm uppercase text-on-surface-variant">SKU</span>
            <input type="text" value={sku} onChange={(e) => setSku(e.target.value)} onBlur={() => sku !== v.sku && save({ sku })} className={input} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-label-sm uppercase text-on-surface-variant">Stock Qty</span>
            <input
              type="number"
              min={0}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              onBlur={() => Number(stock) !== v.stock && save({ stock: Number(stock) })}
              className={`${input} tabular-nums`}
            />
          </label>
        </div>
        <div className="pt-3 mt-auto border-t border-outline-variant flex items-center justify-between">
          <button
            type="button"
            onClick={() =>
              start(async () => {
                const res = await toggleVariant(v.id);
                if (!res.ok) onToast({ text: res.error, tone: 'error' });
                router.refresh();
              })
            }
            className="text-label-md text-primary hover:underline"
          >
            {v.available ? 'Mark Out of Stock' : 'Mark Available'}
          </button>
          <button type="button" onClick={onRemove} className="text-label-md text-error hover:underline">Remove</button>
        </div>
      </div>
    </article>
  );
}

export function VariantsAdmin({
  product,
  variants,
  allProducts,
  shades,
}: {
  product: ProductCard;
  variants: Variant[];
  allProducts: ProductCard[];
  shades: Shade[];
}) {
  const router = useRouter();
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);
  const [assign, setAssign] = useState(false);
  const [removing, setRemoving] = useState<Variant | null>(null);
  const [busy, start] = useTransition();
  const [err, setErr] = useState('');

  const assignedIds = new Set(variants.map((v) => v.shadeId));
  const free = shades.filter((s) => !assignedIds.has(s.id));
  const [shadeId, setShadeId] = useState<number | ''>('');
  const [sku, setSku] = useState('');
  const [stock, setStock] = useState('12');

  const openAssign = () => {
    const first = free[0];
    setShadeId(first?.id ?? '');
    setSku(first ? `${product.sku}-${first.name.split(/\s+/).map((w) => w[0]).join('').toUpperCase()}` : '');
    setStock('12');
    setErr('');
    setAssign(true);
  };

  return (
    <>
      <AdminTopbar
        back="/admin/products"
        title="Product Shade Assignment"
        crumbs={[{ label: 'Products', href: '/admin/products' }, { label: 'Product Shade Assignment' }]}
        hideMenuButton
        actions={
          <button type="button" onClick={openAssign} className={btnPrimary}>
            <Icon name="add" className="text-body-lg" />
            <span>Assign Existing Shade</span>
          </button>
        }
      />
      <main className="flex-1 p-4 md:p-8 max-w-[1280px] w-full mx-auto flex flex-col gap-6">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={product.image} alt="Selected product" className="w-14 h-14 rounded-sm object-cover border border-outline-variant" />
            <div>
              <span className="text-label-sm uppercase tracking-wider text-primary">Assigned Shades For</span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                {product.name} ({product.brand})
              </h2>
            </div>
          </div>
          <select
            value={product.id}
            onChange={(e) => router.push(`/admin/products/${e.target.value}/shades`)}
            className="px-4 py-2.5 bg-surface border border-outline-variant rounded-sm text-body-md min-w-[240px]"
          >
            {allProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.totalShades} shade{p.totalShades === 1 ? '' : 's'})
              </option>
            ))}
          </select>
        </div>

        <Toast text={toast?.text ?? null} tone={toast?.tone} onClose={() => setToast(null)} />

        {variants.length === 0 ? (
          <div className="border border-outline-variant bg-surface-container-lowest p-10 text-center rounded-sm">
            <p className="font-headline text-headline-sm text-on-surface mb-2">No shades assigned yet</p>
            <p className="text-body-md text-on-surface-variant">Use “Assign Existing Shade” to add the first eye close-up for this product.</p>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {variants.map((v) => (
              <VariantCard key={`${v.id}-${v.sku}-${v.stock}-${v.available}`} v={v} onToast={setToast} onRemove={() => setRemoving(v)} />
            ))}
          </section>
        )}
      </main>

      {/* Assign */}
      <Modal open={assign} onClose={() => setAssign(false)}>
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h2 className="font-headline text-headline-sm text-on-surface">Assign Shade to Product</h2>
          <button type="button" onClick={() => setAssign(false)} aria-label="Close"><Icon name="close" /></button>
        </div>
        {free.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">Every existing shade is already assigned to this product. Create a new one in Lens Shades first.</p>
        ) : (
          <>
            <label className="flex flex-col gap-1.5">
              <span className="text-label-md text-on-surface">Select Existing Shade</span>
              <select
                value={shadeId}
                onChange={(e) => {
                  const s = free.find((x) => x.id === Number(e.target.value));
                  setShadeId(Number(e.target.value));
                  if (s) setSku(`${product.sku}-${s.name.split(/\s+/).map((w) => w[0]).join('').toUpperCase()}`);
                }}
                className="px-3.5 py-2 bg-surface border border-outline-variant rounded-sm text-body-md"
              >
                {free.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-on-surface">Variant SKU</span>
                <input value={sku} onChange={(e) => setSku(e.target.value)} type="text" className="px-3.5 py-2 bg-surface border border-outline-variant rounded-sm text-body-md" />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-on-surface">Stock Qty</span>
                <input value={stock} onChange={(e) => setStock(e.target.value)} type="number" min={0} className="px-3.5 py-2 bg-surface border border-outline-variant rounded-sm text-body-md tabular-nums" />
              </label>
            </div>
          </>
        )}
        {err && <p className="text-body-sm text-error">{err}</p>}
        <div className="flex justify-end gap-3 pt-2 border-t border-outline-variant">
          <button type="button" onClick={() => setAssign(false)} className="px-4 py-2 border border-outline-variant rounded-sm text-label-md uppercase">Cancel</button>
          <button
            type="button"
            disabled={busy || free.length === 0 || shadeId === ''}
            onClick={() =>
              start(async () => {
                const res = await assignVariant({ productId: product.id, shadeId: Number(shadeId), sku, stock: Number(stock) });
                if (!res.ok) return setErr(res.error);
                setAssign(false);
                setToast({ text: 'Shade assigned.', tone: 'ok' });
                router.refresh();
              })
            }
            className="px-5 py-2 bg-primary text-on-primary rounded-sm text-label-md uppercase disabled:opacity-60"
          >
            Assign Shade
          </button>
        </div>
      </Modal>

      {/* Remove */}
      <ConfirmDelete
        open={!!removing}
        busy={busy}
        title="Remove Shade from Product?"
        message="Warning: This will remove this shade variant from the selected product on the website, while keeping the reusable shade in Lens Shades."
        onCancel={() => setRemoving(null)}
        onConfirm={() =>
          start(async () => {
            const res = await removeVariant(removing!.id);
            setToast(res.ok ? { text: 'Shade removed from product.', tone: 'ok' } : { text: res.error, tone: 'error' });
            setRemoving(null);
            router.refresh();
          })
        }
      />
    </>
  );
}
