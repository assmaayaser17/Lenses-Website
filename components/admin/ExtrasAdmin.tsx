'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { Icon } from '@/components/ui/Icon';
import { deleteExtra, saveExtra } from '@/lib/actions/admin';
import { ACCESSORIES, fmtEGP, MAKEUP, PRODUCT_STATUSES, type ProductStatus } from '@/lib/config';
import type { ExtraItem } from '@/lib/queries';
import { AdminTopbar, btnPrimary } from './AdminTopbar';
import { ConfirmDelete, Modal, StatusBadge, Toast, uploadImage } from './ui';

const field = 'w-full px-3.5 py-2 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md';
const TABS = [
  { key: 'all', label: 'All' },
  { key: MAKEUP, label: 'Makeup' },
  { key: ACCESSORIES, label: 'Lens Cases & Accessories' },
] as const;
const catLabel = (c: string) => (c === MAKEUP ? 'Makeup' : 'Lens Cases & Accessories');

type Form = {
  category: typeof MAKEUP | typeof ACCESSORIES;
  name: string;
  variantLabel: string;
  description: string;
  price: string;
  origPrice: string;
  stock: string;
  status: ProductStatus;
  image: string;
  images: string[];
};
const blank = (category: Form['category']): Form => ({
  category,
  name: '',
  variantLabel: '',
  description: '',
  price: '',
  origPrice: '',
  stock: '10',
  status: 'Active',
  image: '',
  images: [],
});

/** Admin page for everything that isn't a lens: makeup and lens cases / accessories. */
export function ExtrasAdmin({ items, openNew }: { items: ExtraItem[]; openNew: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('all');
  const [editing, setEditing] = useState<ExtraItem | 'new' | null>(null);
  const [form, setForm] = useState<Form>(blank(MAKEUP));
  const [err, setErr] = useState('');
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);
  const [deleting, setDeleting] = useState<ExtraItem | null>(null);
  const mainRef = useRef<HTMLInputElement>(null);
  const extraRef = useRef<HTMLInputElement>(null);

  const open = (it: ExtraItem | 'new') => {
    setErr('');
    setEditing(it);
    setForm(
      it === 'new'
        ? blank(tab === ACCESSORIES ? ACCESSORIES : MAKEUP)
        : {
            category: it.category,
            name: it.name,
            variantLabel: it.variantLabel,
            description: it.description,
            price: String(it.price),
            origPrice: it.origPrice ? String(it.origPrice) : '',
            stock: String(it.stock),
            status: it.status,
            image: it.image,
            images: it.images,
          },
    );
  };
  const [init, setInit] = useState(false);
  if (openNew && !init) {
    setInit(true);
    open('new');
  }
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  const upload = async (files: FileList | null, main: boolean) => {
    if (!files?.length) return;
    setUploading(true);
    setErr('');
    try {
      for (const f of Array.from(files)) {
        const url = await uploadImage(f);
        setForm((x) => (main ? { ...x, image: url } : { ...x, images: [...x.images, url].slice(0, 8) }));
      }
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const save = () =>
    start(async () => {
      const num = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s) : NaN);
      if (Number.isNaN(num(form.price))) return setErr('Enter the price as a whole number.');
      if (Number.isNaN(num(form.stock))) return setErr('Stock must be a whole number (0 or more).');
      if (form.origPrice && Number.isNaN(num(form.origPrice))) return setErr('Original price must be a whole number.');
      const res = await saveExtra({
        id: editing && editing !== 'new' ? editing.id : undefined,
        category: form.category,
        name: form.name,
        variantLabel: form.variantLabel,
        description: form.description,
        price: num(form.price),
        origPrice: form.origPrice ? num(form.origPrice) : null,
        image: form.image,
        images: form.images,
        stock: num(form.stock),
        status: form.status,
      });
      if (!res.ok) return setErr(res.error);
      setToast({ text: editing === 'new' ? `${form.name} added — it's on the website now.` : `${form.name} saved.`, tone: 'ok' });
      setEditing(null);
      router.refresh();
    });

  const shown = items.filter((i) => tab === 'all' || i.category === tab);
  const isCase = form.category === ACCESSORIES;

  return (
    <>
      <AdminTopbar
        title="Makeup & Cases"
        crumbs={[{ label: 'Dashboard', href: '/admin' }, { label: 'Makeup & Cases' }]}
        actions={
          <button type="button" onClick={() => open('new')} className={btnPrimary}>
            <Icon name="add" className="text-body-lg" />
            <span>Add Item</span>
          </button>
        }
      />
      <main className="flex-1 p-4 md:p-8 max-w-[1280px] w-full mx-auto flex flex-col gap-6">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const n = t.key === 'all' ? items.length : items.filter((i) => i.category === t.key).length;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-4 py-2 rounded-sm border text-label-md ${tab === t.key ? 'bg-primary text-on-primary border-primary' : 'bg-surface-container-lowest border-outline-variant hover:border-primary'}`}
              >
                {t.label} <span className="tabular-nums opacity-80">({n})</span>
              </button>
            );
          })}
        </div>
        <Toast text={toast?.text ?? null} tone={toast?.tone} onClose={() => setToast(null)} />

        {shown.length === 0 ? (
          <div className="border border-dashed border-outline rounded-sm p-10 text-center text-on-surface-variant">
            Nothing here yet — tap <strong>Add Item</strong> to add your first one.
          </div>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {shown.map((it) => (
              <article key={it.id} className="bg-surface-container-lowest border border-outline-variant rounded-sm overflow-hidden flex flex-col">
                <div className="aspect-square bg-white border-b border-outline-variant">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.image} alt={it.name} className="w-full h-full object-contain p-4" />
                </div>
                <div className="p-5 flex flex-col gap-2 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-label-sm uppercase tracking-wider text-primary">{catLabel(it.category)}</span>
                    <StatusBadge status={it.status} />
                  </div>
                  <h3 className="font-headline text-headline-sm text-on-surface">{it.name}</h3>
                  {it.variantLabel && <p className="text-body-sm text-on-surface-variant">{it.variantLabel}</p>}
                  <p className="text-body-md tabular-nums">
                    {fmtEGP(it.price)}
                    {it.origPrice ? <span className="ml-2 text-body-sm text-on-surface-variant line-through">{fmtEGP(it.origPrice)}</span> : null}
                  </p>
                  <p className={`text-body-sm tabular-nums ${it.available ? 'text-on-surface-variant' : 'text-error'}`}>
                    {it.available ? `${it.stock} in stock` : 'Sold out'}
                  </p>
                  <div className="mt-auto pt-3 border-t border-outline-variant flex items-center justify-between">
                    <div className="flex gap-4">
                      <button type="button" onClick={() => open(it)} className="text-label-md text-primary hover:underline">Edit</button>
                      <Link href={`/product/${it.slug}`} target="_blank" className="text-label-md text-on-surface-variant hover:text-primary">View</Link>
                    </div>
                    <button type="button" onClick={() => setDeleting(it)} className="text-label-md text-error hover:underline">Delete</button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      <Modal open={!!editing} onClose={() => setEditing(null)} width="max-w-xl">
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h2 className="font-headline text-headline-sm text-on-surface">{editing === 'new' ? 'Add Item' : 'Edit Item'}</h2>
          <button type="button" onClick={() => setEditing(null)} aria-label="Close"><Icon name="close" /></button>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-label-md">Section *</span>
          <div className="grid grid-cols-2 gap-2">
            {[MAKEUP, ACCESSORIES].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => set({ category: c as Form['category'] })}
                className={`px-3 py-2 rounded-sm border text-label-md ${form.category === c ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant hover:border-primary'}`}
              >
                {catLabel(c)}
              </button>
            ))}
          </div>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">Name *</span>
          <input value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder={isCase ? 'e.g. Magic Box' : 'e.g. Cybele Extra Volume 3D Mascara'} className={field} />
        </label>

        {!isCase && (
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">Shade / Color</span>
            <input value={form.variantLabel} onChange={(e) => set({ variantLabel: e.target.value })} placeholder="e.g. 01 Dark Black (optional)" className={field} />
          </label>
        )}

        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">{isCase ? "What's in the box (one item per line)" : 'Description'}</span>
          <textarea
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
            rows={3}
            placeholder={isCase ? 'Contact Lens Case\nInsertion & Removal Tools' : 'e.g. 4 shades long lasting matte blusher'}
            className={field}
          />
        </label>

        <div className="grid grid-cols-3 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">Price (EGP) *</span>
            <input type="number" min={1} value={form.price} onChange={(e) => set({ price: e.target.value })} className={`${field} tabular-nums`} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">Old price</span>
            <input type="number" min={0} value={form.origPrice} onChange={(e) => set({ origPrice: e.target.value })} placeholder="optional" className={`${field} tabular-nums`} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md">Stock *</span>
            <input type="number" min={0} value={form.stock} onChange={(e) => set({ stock: e.target.value })} className={`${field} tabular-nums`} />
          </label>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-label-md">Photos *</span>
          <div className="flex flex-wrap items-center gap-3">
            {form.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.image} alt="" className="w-20 h-20 object-contain bg-white rounded-sm border border-primary" />
            ) : (
              <div className="w-20 h-20 border border-dashed border-outline rounded-sm bg-surface-container-low" />
            )}
            {form.images.map((u) => (
              <div key={u} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" className="w-20 h-20 object-contain bg-white rounded-sm border border-outline-variant" />
                <button
                  type="button"
                  aria-label="Remove photo"
                  onClick={() => set({ images: form.images.filter((x) => x !== u) })}
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-charcoal text-white flex items-center justify-center"
                >
                  <Icon name="close" className="text-body-sm" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={uploading} onClick={() => mainRef.current?.click()} className="px-3 py-1.5 bg-surface-container text-on-primary-container border border-outline rounded-sm text-label-md">
              {uploading ? 'Uploading…' : form.image ? 'Replace Main Photo' : 'Upload Main Photo'}
            </button>
            <button type="button" disabled={uploading || !form.image} onClick={() => extraRef.current?.click()} className="px-3 py-1.5 border border-outline-variant rounded-sm text-label-md disabled:opacity-50">
              Add More Photos
            </button>
          </div>
          <input ref={mainRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { upload(e.target.files, true); e.target.value = ''; }} />
          <input ref={extraRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { upload(e.target.files, false); e.target.value = ''; }} />
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">Status</span>
          <select value={form.status} onChange={(e) => set({ status: e.target.value as ProductStatus })} className={field}>
            {PRODUCT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === 'Active' ? 'Active — shown on the website' : s === 'Draft' ? 'Draft — hidden from the website' : 'Out of Stock — shown as sold out'}
              </option>
            ))}
          </select>
        </label>

        {err && <p className="text-body-sm text-error">{err}</p>}
        <div className="flex justify-end gap-3 pt-3 border-t border-outline-variant">
          <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border border-outline-variant rounded-sm text-label-md uppercase">Cancel</button>
          <button type="button" disabled={busy || uploading} onClick={save} className="px-5 py-2 bg-primary text-on-primary rounded-sm text-label-md uppercase disabled:opacity-60">
            {busy ? 'Saving…' : editing === 'new' ? 'Add Item' : 'Save Changes'}
          </button>
        </div>
      </Modal>

      <ConfirmDelete
        icon
        open={!!deleting}
        busy={busy}
        title={`Delete ${deleting?.name ?? 'item'}?`}
        message="It will be removed from the website. Past orders keep their record."
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          start(async () => {
            const res = await deleteExtra(deleting!.id);
            setToast(res.ok ? { text: 'Item deleted.', tone: 'ok' } : { text: res.error, tone: 'error' });
            setDeleting(null);
            router.refresh();
          })
        }
      />
    </>
  );
}
