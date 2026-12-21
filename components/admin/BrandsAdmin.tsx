'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { Icon } from '@/components/ui/Icon';
import { deleteBrand, saveBrand } from '@/lib/actions/admin';
import { fmtEGP } from '@/lib/config';
import type { AdminBrand } from '@/lib/queries';
import { AdminTopbar, btnPrimary } from './AdminTopbar';
import { ConfirmDelete, Modal, Toast, uploadImage } from './ui';

const field = 'w-full px-3.5 py-2 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md';

/** Lens brands: add a brand, then add its colors straight from its card. */
export function BrandsAdmin({ brands, openNew }: { brands: AdminBrand[]; openNew: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [editing, setEditing] = useState<AdminBrand | 'new' | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [image, setImage] = useState('');
  const [err, setErr] = useState('');
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminBrand | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const open = (b: AdminBrand | 'new') => {
    setErr('');
    setEditing(b);
    setName(b === 'new' ? '' : b.name);
    setDesc(b === 'new' ? '' : b.description);
    setImage(b === 'new' ? '' : b.image);
  };
  const [init, setInit] = useState(false);
  if (openNew && !init) {
    setInit(true);
    open('new');
  }

  const addColor = (brand: string) => `/admin/shades?new=1&brand=${encodeURIComponent(brand)}`;

  return (
    <>
      <AdminTopbar
        title="Brands"
        crumbs={[{ label: 'Dashboard', href: '/admin' }, { label: 'Brands' }]}
        actions={
          <button type="button" onClick={() => open('new')} className={btnPrimary}>
            <Icon name="add" className="text-body-lg" />
            <span>Add Brand</span>
          </button>
        }
      />
      <main className="flex-1 p-4 md:p-8 max-w-[1280px] w-full mx-auto flex flex-col gap-6">
        <div className="bg-surface-container-low border border-outline-variant rounded-sm px-5 py-3">
          <p className="text-body-md text-on-surface">
            <span className="tabular-nums">{brands.length}</span> lens brands. Add a brand, then use <strong>Add Color</strong> on its card to put colors in it.
          </p>
        </div>
        <Toast text={toast?.text ?? null} tone={toast?.tone} onClose={() => setToast(null)} />
        {justAdded && (
          <div className="border border-primary bg-surface-container-lowest rounded-sm px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-body-md">
              <strong>{justAdded}</strong> is ready. Add its first color so it shows on the website.
            </p>
            <Link href={addColor(justAdded)} className={btnPrimary}>
              <Icon name="add" className="text-body-lg" />
              <span>Add First Color</span>
            </Link>
          </div>
        )}

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {brands.map((b) => (
            <article key={b.id} className="bg-surface-container-lowest border border-outline-variant rounded-sm overflow-hidden flex flex-col">
              <div className="relative aspect-[4/3] overflow-hidden bg-surface-container-low">
                {b.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.cover} alt={b.name} className="absolute inset-0 w-full h-full object-cover object-[center_30%]" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                    <Icon name="image" className="text-headline-lg" />
                  </div>
                )}
              </div>
              <div className="p-5 flex flex-col gap-2 flex-1">
                <h3 className="font-headline text-headline-sm text-on-surface">{b.name}</h3>
                <p className="text-body-sm text-on-surface-variant tabular-nums">
                  {b.productCount === 0
                    ? 'No colors yet'
                    : `${b.productCount} color${b.productCount === 1 ? '' : 's'}${b.minPrice != null ? ` • from ${fmtEGP(b.minPrice)}` : ''}`}
                  {b.productCount > 0 && b.activeCount < b.productCount ? ` • ${b.productCount - b.activeCount} hidden` : ''}
                </p>
                {b.description && <p className="text-body-sm text-on-surface-variant line-clamp-2">{b.description}</p>}
                <Link
                  href={addColor(b.name)}
                  className="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-primary text-on-primary rounded-sm text-label-md uppercase tracking-wider hover:bg-charcoal transition-colors"
                >
                  <Icon name="add" className="text-body-lg" />
                  Add Color
                </Link>
                <div className="mt-auto pt-3 border-t border-outline-variant flex items-center justify-between">
                  <div className="flex gap-4">
                    <button type="button" onClick={() => open(b)} className="text-label-md text-primary hover:underline">Edit</button>
                    {b.productCount > 0 && (
                      <Link href={`/admin/products?q=${encodeURIComponent(b.name)}`} className="text-label-md text-on-surface-variant hover:text-primary">
                        View Colors
                      </Link>
                    )}
                  </div>
                  <button type="button" onClick={() => setDeleting(b)} className="text-label-md text-error hover:underline">Delete</button>
                </div>
              </div>
            </article>
          ))}
        </section>
      </main>

      <Modal open={!!editing} onClose={() => setEditing(null)}>
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h2 className="font-headline text-headline-sm text-on-surface">{editing === 'new' ? 'Add Brand' : 'Edit Brand'}</h2>
          <button type="button" onClick={() => setEditing(null)} aria-label="Close"><Icon name="close" /></button>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">Brand Name *</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Urban Layer" className={field} />
          {editing && editing !== 'new' && editing.productCount > 0 && name.trim() !== editing.name && (
            <span className="text-body-sm text-on-surface-variant">All {editing.productCount} colors will move to the new name.</span>
          )}
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">Description</span>
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} placeholder="Shown at the top of the brand page (optional)" className={field} />
        </label>
        <div className="flex flex-col gap-1.5">
          <span className="text-label-md">Cover Photo</span>
          <div className="flex items-center gap-3">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="" className="w-20 h-16 object-cover rounded-sm border border-outline-variant" />
            ) : (
              <div className="w-20 h-16 border border-dashed border-outline rounded-sm bg-surface-container-low" />
            )}
            <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="px-3 py-1.5 bg-surface-container text-on-primary-container border border-outline rounded-sm text-label-md">
              {uploading ? 'Uploading…' : image ? 'Replace Photo' : 'Upload Photo'}
            </button>
            {image && (
              <button type="button" onClick={() => setImage('')} className="text-label-md text-on-surface-variant hover:text-error">Remove</button>
            )}
          </div>
          <span className="text-body-sm text-on-surface-variant">Optional — without one, the brand uses a photo of its latest color.</span>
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
        {err && <p className="text-body-sm text-error">{err}</p>}
        <div className="flex justify-end gap-3 pt-3 border-t border-outline-variant">
          <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border border-outline-variant rounded-sm text-label-md uppercase">Cancel</button>
          <button
            type="button"
            disabled={busy || uploading}
            onClick={() =>
              start(async () => {
                const isNew = editing === 'new';
                const res = await saveBrand({ id: isNew ? undefined : (editing as AdminBrand).id, name, description: desc, image });
                if (!res.ok) return setErr(res.error);
                setToast({ text: isNew ? 'Brand added.' : 'Brand saved.', tone: 'ok' });
                setJustAdded(isNew ? name.trim() : null);
                setEditing(null);
                router.refresh();
              })
            }
            className="px-5 py-2 bg-primary text-on-primary rounded-sm text-label-md uppercase disabled:opacity-60"
          >
            {busy ? 'Saving…' : 'Save Brand'}
          </button>
        </div>
      </Modal>

      <ConfirmDelete
        icon
        open={!!deleting}
        busy={busy}
        title={`Delete ${deleting?.name ?? 'brand'}?`}
        message={
          deleting && deleting.productCount > 0
            ? `${deleting.name} still has ${deleting.productCount} color(s). Delete or move them to another brand first.`
            : 'The brand will be removed.'
        }
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          start(async () => {
            const res = await deleteBrand(deleting!.id);
            setToast(res.ok ? { text: 'Brand deleted.', tone: 'ok' } : { text: res.error, tone: 'error' });
            setDeleting(null);
            router.refresh();
          })
        }
      />
    </>
  );
}
