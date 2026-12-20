'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { deleteCollection, saveCollection, toggleCollection } from '@/lib/actions/admin';
import type { Collection, ProductCard } from '@/lib/queries';
import { Icon } from '@/components/ui/Icon';
import { AdminTopbar, btnPrimary } from './AdminTopbar';
import { ConfirmDelete, Modal, Toast, uploadImage } from './ui';

const field = 'px-3.5 py-2 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md';

export function CollectionsAdmin({ collections, products, openNew }: { collections: Collection[]; products: ProductCard[]; openNew: boolean }) {
  const router = useRouter();
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);
  const [busy, start] = useTransition();
  const [editing, setEditing] = useState<Collection | 'new' | null>(openNew ? 'new' : null);
  const [deleting, setDeleting] = useState<Collection | null>(null);
  const [reassign, setReassign] = useState('');
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [image, setImage] = useState('');
  const [ids, setIds] = useState<number[]>([]);
  const [err, setErr] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const openEdit = (c: Collection | 'new') => {
    setEditing(c);
    setErr('');
    if (c === 'new') {
      setName(''); setDesc(''); setImage(''); setIds([]);
    } else {
      setName(c.name); setDesc(c.description); setImage(c.image);
      setIds(products.filter((p) => p.collectionId === c.id).map((p) => p.id));
    }
  };
  // open modal state initialised for ?new=1
  const [init, setInit] = useState(false);
  if (openNew && !init) { setInit(true); openEdit('new'); }

  const save = () =>
    start(async () => {
      const res = await saveCollection({ id: editing && editing !== 'new' ? editing.id : undefined, name, description: desc, image, productIds: ids });
      if (!res.ok) return setErr(res.error);
      setToast({ text: editing === 'new' ? 'Collection created.' : 'Collection updated.', tone: 'ok' });
      setEditing(null);
      router.refresh();
    });

  const others = collections.filter((c) => c.id !== deleting?.id);

  return (
    <>
      <AdminTopbar
        title="Collections"
        crumbs={[{ label: 'Dashboard', href: '/admin' }, { label: 'Collections' }]}
        actions={
          <button type="button" onClick={() => openEdit('new')} className={btnPrimary}>
            <Icon name="add" className="text-body-lg" />
            <span>Add Collection</span>
          </button>
        }
      />
      <main className="flex-1 p-4 md:p-8 max-w-[1280px] w-full mx-auto flex flex-col gap-6">
        <Toast text={toast?.text ?? null} tone={toast?.tone} onClose={() => setToast(null)} />
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {collections.map((c) => (
            <article key={c.id} className="bg-surface-container-lowest border border-outline-variant rounded-sm overflow-hidden flex flex-col">
              <div className="aspect-[16/9] bg-surface-container-low relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.image && <img src={c.image} alt={c.name} className="w-full h-full object-cover" />}
                <span className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-sm text-label-sm uppercase ${c.active ? 'bg-surface-container text-on-primary-container border border-outline' : 'bg-charcoal text-on-primary'}`}>
                  {c.active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="p-5 flex flex-col gap-2 flex-1">
                <h3 className="font-headline text-headline-sm text-on-surface">{c.name}</h3>
                <p className="text-body-sm text-on-surface-variant flex-1">{c.description}</p>
                <p className="text-label-md text-primary">{c.productCount} product{c.productCount === 1 ? '' : 's'}</p>
                <div className="pt-3 mt-1 border-t border-outline-variant flex items-center justify-between">
                  <div className="flex gap-4">
                    <button type="button" onClick={() => openEdit(c)} className="text-label-md text-primary hover:underline">Edit</button>
                    <button
                      type="button"
                      onClick={() => start(async () => { await toggleCollection(c.id); router.refresh(); })}
                      className="text-label-md text-on-surface-variant hover:text-primary"
                    >
                      {c.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                  <button type="button" onClick={() => { setDeleting(c); setReassign(''); }} className="text-label-md text-error hover:underline">Delete</button>
                </div>
              </div>
            </article>
          ))}
        </section>
      </main>

      <Modal open={!!editing} onClose={() => setEditing(null)} width="max-w-xl">
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h2 className="font-headline text-headline-sm text-on-surface">{editing === 'new' ? 'Add Collection' : 'Edit Collection'}</h2>
          <button type="button" onClick={() => setEditing(null)} aria-label="Close"><Icon name="close" /></button>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">Collection Name *</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">Description</span>
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} className={field} />
        </label>
        <div className="flex items-center gap-3">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="w-16 h-12 object-cover rounded-sm border border-outline-variant" />
          ) : (
            <div className="w-16 h-12 border border-dashed border-outline rounded-sm bg-surface-container-low" />
          )}
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="px-3 py-1.5 bg-surface-container text-on-primary-container border border-outline rounded-sm text-label-md"
          >
            {uploading ? 'Uploading…' : image ? 'Replace Cover' : 'Upload Cover Image'}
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
              try { setImage(await uploadImage(f)); } catch (x) { setErr(x instanceof Error ? x.message : 'Upload failed'); } finally { setUploading(false); }
            }}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-label-md">Assign Products</span>
          <div className="border border-outline-variant rounded-sm max-h-48 overflow-y-auto divide-y divide-outline-variant">
            {products.map((p) => (
              <label key={p.id} className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-surface-container-low">
                <input
                  type="checkbox"
                  checked={ids.includes(p.id)}
                  onChange={(e) => setIds((a) => (e.target.checked ? [...a, p.id] : a.filter((x) => x !== p.id)))}
                  className="text-primary focus:ring-primary border-outline rounded-sm"
                />
                <span className="text-body-md">{p.name}</span>
                <span className="text-body-sm text-on-surface-variant ml-auto">{p.brand}</span>
              </label>
            ))}
          </div>
        </div>
        {err && <p className="text-body-sm text-error">{err}</p>}
        <div className="flex justify-end gap-3 pt-3 border-t border-outline-variant">
          <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border border-outline-variant rounded-sm text-label-md uppercase">Cancel</button>
          <button type="button" disabled={busy || uploading} onClick={save} className="px-5 py-2 bg-primary text-on-primary rounded-sm text-label-md uppercase disabled:opacity-60">
            {busy ? 'Saving…' : 'Save Collection'}
          </button>
        </div>
      </Modal>

      <ConfirmDelete
        icon
        open={!!deleting}
        busy={busy}
        title="Delete Collection?"
        message={`Warning: Deleting "${deleting?.name}" will remove it from the website. Its ${deleting?.productCount ?? 0} product(s) will stay in the catalog.`}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          start(async () => {
            const res = await deleteCollection(deleting!.id, reassign ? Number(reassign) : null);
            setToast(res.ok ? { text: 'Collection deleted.', tone: 'ok' } : { text: res.error, tone: 'error' });
            setDeleting(null);
            router.refresh();
          })
        }
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-label-md">Reassign Products To</span>
          <select value={reassign} onChange={(e) => setReassign(e.target.value)} className={field}>
            <option value="">No collection</option>
            {others.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
      </ConfirmDelete>
    </>
  );
}
