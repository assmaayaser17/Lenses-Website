'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { deleteShade, saveShade } from '@/lib/actions/admin';
import type { Shade } from '@/lib/queries';
import { COLOR_FAMILIES, isLensBrand } from '@/lib/config';
import { Icon } from '@/components/ui/Icon';
import { AdminTopbar, btnPrimary } from './AdminTopbar';
import { ConfirmDelete, Modal, Toast, uploadImage } from './ui';

const field = 'px-3.5 py-2 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md';

type BrandDefault = { brand: string; price: number | null; color: string };
type BrandRow = { key: number; brand: string; color: string; price: string; stock: string };
let rowKey = 0;
const newRow = (): BrandRow => ({ key: ++rowKey, brand: '', color: '', price: '', stock: '10' });

export function ShadesAdmin({ shades, brands, openNew, presetBrand }: { shades: Shade[]; brands: BrandDefault[]; openNew: boolean; presetBrand?: string }) {
  const router = useRouter();
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);
  const [busy, start] = useTransition();
  const [editing, setEditing] = useState<Shade | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Shade | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [image, setImage] = useState('');
  const [err, setErr] = useState('');
  const [uploading, setUploading] = useState(false);
  const [links, setLinks] = useState<BrandRow[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const openEdit = (s: Shade | 'new', withLink = s === 'new') => {
    setEditing(s);
    setErr('');
    setName(s === 'new' ? '' : s.name);
    setDesc(s === 'new' ? '' : s.description);
    setImage(s === 'new' ? '' : s.image);
    setLinks(withLink ? [newRow()] : []);
  };
  const inBrands = editing && editing !== 'new' ? editing.brands : [];
  const setRow = (key: number, patch: Partial<BrandRow>) => setLinks((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const pickBrand = (key: number, brand: string) => {
    const def = brands.find((b) => b.brand === brand);
    setRow(key, { brand, price: def?.price != null ? String(def.price) : '', color: def?.color ?? '' });
  };
  const [init, setInit] = useState(false);
  if (openNew && !init) {
    setInit(true);
    openEdit('new');
    const def = presetBrand ? brands.find((b) => b.brand === presetBrand) : undefined;
    if (def) setLinks([{ ...newRow(), brand: def.brand, price: def.price != null ? String(def.price) : '', color: def.color }]);
  }

  return (
    <>
      <AdminTopbar
        title="Lens Shades"
        crumbs={[{ label: 'Dashboard', href: '/admin' }, { label: 'Lens Shades' }]}
        actions={
          <button type="button" onClick={() => openEdit('new')} className={btnPrimary}>
            <Icon name="add" className="text-body-lg" />
            <span>Add New Shade</span>
          </button>
        }
      />
      <main className="flex-1 p-4 md:p-8 max-w-[1280px] w-full mx-auto flex flex-col gap-6">
        <div className="bg-surface-container-low border border-outline-variant rounded-sm px-5 py-3 flex items-center justify-between">
          <p className="text-body-md text-on-surface">
            <span className="tabular-nums">{shades.length}</span> Shades — reusable eye close-ups that can be assigned to any product.
          </p>
        </div>
        <Toast text={toast?.text ?? null} tone={toast?.tone} onClose={() => setToast(null)} />
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {shades.map((s) => (
            <article key={s.id} className="bg-surface-container-lowest border border-outline-variant rounded-sm overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-surface-container-low">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.image} alt={s.name} className="w-full h-full object-cover" />
              </div>
              <div className="p-5 flex flex-col gap-3 flex-1">
                <div>
                  <h3 className="font-headline text-headline-sm text-on-surface">{s.name}</h3>
                  <p className="text-body-sm text-on-surface-variant">{s.description}</p>
                </div>
                <div className="flex flex-wrap gap-1.5 flex-1 content-start">
                  {s.products.length === 0 ? (
                    <span className="text-body-sm text-on-surface-variant">Not assigned to any product</span>
                  ) : (
                    s.products.map((p) => (
                      <span key={p} className="px-2 py-0.5 bg-surface-container text-on-primary-container border border-outline rounded-sm text-label-sm">{p}</span>
                    ))
                  )}
                </div>
                <div className="pt-3 border-t border-outline-variant flex items-center justify-between">
                  <div className="flex gap-4">
                    <button type="button" onClick={() => openEdit(s)} className="text-label-md text-primary hover:underline">Edit</button>
                    <button type="button" onClick={() => openEdit(s, true)} className="text-label-md text-on-surface-variant hover:text-primary">Add to Brand</button>
                  </div>
                  <button type="button" onClick={() => setDeleting(s)} className="text-label-md text-error hover:underline">Delete</button>
                </div>
              </div>
            </article>
          ))}
        </section>
      </main>

      <Modal open={!!editing} onClose={() => setEditing(null)} width="max-w-xl">
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h2 className="font-headline text-headline-sm text-on-surface">{editing === 'new' ? 'Add New Shade' : 'Edit Shade'}</h2>
          <button type="button" onClick={() => setEditing(null)} aria-label="Close"><Icon name="close" /></button>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">Shade Name *</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">Description</span>
          <input value={desc} onChange={(e) => setDesc(e.target.value)} className={field} />
        </label>
        <div className="flex items-center gap-3">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="w-20 h-16 object-cover rounded-sm border border-outline-variant" />
          ) : (
            <div className="w-20 h-16 border border-dashed border-outline rounded-sm bg-surface-container-low" />
          )}
          <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="px-3 py-1.5 bg-surface-container text-on-primary-container border border-outline rounded-sm text-label-md">
            {uploading ? 'Uploading…' : image ? 'Replace Image' : 'Upload Eye Close-up'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              setUploading(true);
              try { setImage(await uploadImage(f)); setErr(''); } catch (x) { setErr(x instanceof Error ? x.message : 'Upload failed'); } finally { setUploading(false); }
            }}
          />
        </div>
        <div className="flex flex-col gap-3 border-t border-outline-variant pt-4">
          <div>
            <p className="text-label-md">Add to Brand</p>
            <p className="text-body-sm text-on-surface-variant">
              Choose the brand this color belongs to. It appears in that brand on the website as soon as you save, with the brand&apos;s lens details (diameter,
              duration…) copied from its other colors.
            </p>
          </div>
          {inBrands.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-body-sm text-on-surface-variant">Already in:</span>
              {inBrands.map((b) => (
                <span key={b} className="px-2 py-0.5 bg-surface-container text-on-primary-container border border-outline rounded-sm text-label-sm">{b}</span>
              ))}
            </div>
          )}
          {links.map((l) => {
            const lens = !l.brand || isLensBrand(l.brand);
            return (
              <div key={l.key} className="grid grid-cols-2 sm:grid-cols-[1fr_7rem_5.5rem_4.5rem_auto] gap-2 items-end border border-outline-variant rounded-sm p-3 sm:border-0 sm:p-0">
                <label className="col-span-2 sm:col-span-1 flex flex-col gap-1">
                  <span className="text-body-sm text-on-surface-variant">Brand</span>
                  <select value={l.brand} onChange={(e) => pickBrand(l.key, e.target.value)} className={field}>
                    <option value="">Choose a brand…</option>
                    {brands.map((b) => (
                      <option key={b.brand} value={b.brand} disabled={inBrands.includes(b.brand) || links.some((x) => x.key !== l.key && x.brand === b.brand)}>
                        {b.brand}
                        {inBrands.includes(b.brand) ? ' (already in)' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-body-sm text-on-surface-variant">Color family</span>
                  <select value={l.color} onChange={(e) => setRow(l.key, { color: e.target.value })} className={field}>
                    {!lens && <option value="">None</option>}
                    {lens && !l.color && <option value="">Choose…</option>}
                    {COLOR_FAMILIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-body-sm text-on-surface-variant">Price (EGP)</span>
                  <input type="number" min={1} value={l.price} onChange={(e) => setRow(l.key, { price: e.target.value })} className={`${field} tabular-nums`} />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-body-sm text-on-surface-variant">Stock</span>
                  <input type="number" min={0} value={l.stock} onChange={(e) => setRow(l.key, { stock: e.target.value })} className={`${field} tabular-nums`} />
                </label>
                <button type="button" aria-label="Remove row" onClick={() => setLinks((ls) => ls.filter((x) => x.key !== l.key))} className="h-[38px] px-2 text-on-surface-variant hover:text-error justify-self-end">
                  <Icon name="close" />
                </button>
              </div>
            );
          })}
          <button type="button" onClick={() => setLinks((ls) => [...ls, newRow()])} className="self-start inline-flex items-center gap-1.5 text-label-md text-primary hover:underline">
            <Icon name="add" className="text-body-md" />
            {links.length ? 'Add to another brand' : 'Add to a brand'}
          </button>
        </div>
        {err && <p className="text-body-sm text-error">{err}</p>}
        <div className="flex justify-end gap-3 pt-3 border-t border-outline-variant">
          <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border border-outline-variant rounded-sm text-label-md uppercase">Cancel</button>
          <button
            type="button"
            disabled={busy || uploading}
            onClick={() =>
              start(async () => {
                const chosen = links.filter((l) => l.brand);
                for (const l of chosen) {
                  if (isLensBrand(l.brand) && !l.color) return setErr(`Choose a color family for ${l.brand} (used by Shop by Color).`);
                  if (!/^\d+$/.test(l.price.trim()) || Number(l.price) < 1) return setErr(`Enter the price for ${l.brand}.`);
                  if (!/^\d+$/.test(l.stock.trim())) return setErr('Stock must be a whole number (0 or more).');
                }
                const res = await saveShade({
                  id: editing && editing !== 'new' ? editing.id : undefined,
                  name,
                  description: desc,
                  image,
                  brands: chosen.map((l) => ({ brand: l.brand, color: l.color as never, price: Number(l.price), stock: Number(l.stock) })),
                });
                if (!res.ok) return setErr(res.error);
                setToast({ text: chosen.length ? `Shade saved and added to ${chosen.map((l) => l.brand).join(', ')}.` : 'Shade saved.', tone: 'ok' });
                setEditing(null);
                router.refresh();
              })
            }
            className="px-5 py-2 bg-primary text-on-primary rounded-sm text-label-md uppercase disabled:opacity-60"
          >
            {busy ? 'Saving…' : 'Save Shade'}
          </button>
        </div>
      </Modal>

      <ConfirmDelete
        icon
        open={!!deleting}
        busy={busy}
        title="Delete Shade?"
        message={
          deleting && deleting.products.length
            ? `Warning: "${deleting.name}" is assigned to ${deleting.products.join(', ')}. Deleting it removes those variants too.`
            : `Delete "${deleting?.name}"? It isn't assigned to any product.`
        }
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          start(async () => {
            const res = await deleteShade(deleting!.id);
            setToast(res.ok ? { text: 'Shade deleted.', tone: 'ok' } : { text: res.error, tone: 'error' });
            setDeleting(null);
            router.refresh();
          })
        }
      />
    </>
  );
}
