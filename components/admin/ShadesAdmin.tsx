'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { deleteShade, saveShade } from '@/lib/actions/admin';
import type { Shade } from '@/lib/queries';
import { Icon } from '@/components/ui/Icon';
import { AdminTopbar, btnPrimary } from './AdminTopbar';
import { ConfirmDelete, Modal, Toast, uploadImage } from './ui';

const field = 'px-3.5 py-2 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md';

export function ShadesAdmin({ shades, openNew }: { shades: Shade[]; openNew: boolean }) {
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
  const fileRef = useRef<HTMLInputElement>(null);

  const openEdit = (s: Shade | 'new') => {
    setEditing(s);
    setErr('');
    setName(s === 'new' ? '' : s.name);
    setDesc(s === 'new' ? '' : s.description);
    setImage(s === 'new' ? '' : s.image);
  };
  const [init, setInit] = useState(false);
  if (openNew && !init) { setInit(true); openEdit('new'); }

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
                    <Link href="/admin/products" className="text-label-md text-on-surface-variant hover:text-primary">Assign to Products</Link>
                  </div>
                  <button type="button" onClick={() => setDeleting(s)} className="text-label-md text-error hover:underline">Delete</button>
                </div>
              </div>
            </article>
          ))}
        </section>
      </main>

      <Modal open={!!editing} onClose={() => setEditing(null)}>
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
        {err && <p className="text-body-sm text-error">{err}</p>}
        <div className="flex justify-end gap-3 pt-3 border-t border-outline-variant">
          <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border border-outline-variant rounded-sm text-label-md uppercase">Cancel</button>
          <button
            type="button"
            disabled={busy || uploading}
            onClick={() =>
              start(async () => {
                const res = await saveShade({ id: editing && editing !== 'new' ? editing.id : undefined, name, description: desc, image });
                if (!res.ok) return setErr(res.error);
                setToast({ text: 'Shade saved.', tone: 'ok' });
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
