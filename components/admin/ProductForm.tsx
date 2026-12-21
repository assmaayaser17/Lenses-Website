'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { saveProduct } from '@/lib/actions/admin';
import { COLOR_FAMILIES, PRODUCT_STATUSES } from '@/lib/config';
import type { Collection, ProductDetail } from '@/lib/queries';
import { Icon } from '@/components/ui/Icon';
import { AdminTopbar } from './AdminTopbar';
import { uploadImage } from './ui';

const field = 'px-3.5 py-2.5 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md';
const card = 'bg-surface-container-lowest border border-outline-variant rounded-sm p-6 flex flex-col gap-4';
const cardTitle = 'font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-3';

export function ProductForm({
  product,
  collections,
  created,
  brands = [],
  presetBrand,
}: {
  product: ProductDetail | null;
  collections: Collection[];
  created?: boolean;
  brands?: string[];
  presetBrand?: string;
}) {
  const router = useRouter();
  const edit = !!product;
  const [pending, start] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    created ? { ok: true, text: 'Product created. Now assign its eye close-up shades below.' } : null,
  );
  const [image, setImage] = useState(product?.image ?? '');
  const [images, setImages] = useState<string[]>(product?.images.map((i) => i.url) ?? []);
  const [uploading, setUploading] = useState(false);
  const mainInput = useRef<HTMLInputElement>(null);
  const extraInput = useRef<HTMLInputElement>(null);

  async function pick(file: File | undefined, target: 'main' | 'extra') {
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const url = await uploadImage(file);
      if (target === 'main') setImage(url);
      else setImages((a) => [...a, url].slice(0, 8));
    } catch (e) {
      setFeedback({ ok: false, text: e instanceof Error ? e.message : 'Upload failed' });
    } finally {
      setUploading(false);
    }
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? '');
    const num = (k: string) => (s(k).trim() === '' ? null : Number(s(k)));
    if (!image) return setFeedback({ ok: false, text: 'Please add a main product image.' });
    start(async () => {
      const res = await saveProduct({
        id: product?.id,
        name: s('name'),
        sku: s('sku'),
        brand: s('brand'),
        shortDesc: s('shortDesc'),
        description: s('description'),
        price: Number(s('price')),
        origPrice: num('origPrice'),
        image,
        images,
        collectionId: s('collectionId') ? Number(s('collectionId')) : null,
        color: s('color') as (typeof COLOR_FAMILIES)[number] | '',
        status: s('status') as (typeof PRODUCT_STATUSES)[number],
        bestSeller: f.get('bestSeller') === 'on',
        lensType: s('lensType'),
        material: s('material'),
        waterContent: s('waterContent'),
        diameter: s('diameter'),
        baseCurve: s('baseCurve'),
        duration: s('duration'),
        powers: s('powers'),
        vision: s('vision'),
        effect: s('effect'),
      });
      if (!res.ok) return setFeedback({ ok: false, text: res.error });
      if (edit) {
        setFeedback({ ok: true, text: `"${s('name')}" saved successfully.` });
        router.refresh();
      } else router.push(`/admin/products/${res.id}/edit?created=1`);
    });
  }

  return (
    <>
      <AdminTopbar
        back="/admin/products"
        title={edit ? `Edit Product: ${product!.name}` : 'Add New Product'}
        crumbs={[{ label: 'Products', href: '/admin/products' }, { label: edit ? 'Edit Product' : 'Add Product' }]}
        hideMenuButton
        actions={
          <div className="hidden sm:inline-flex border border-outline-variant rounded-sm overflow-hidden">
            <Link href="/admin/products/new" className={`px-3 py-1.5 text-label-md ${!edit ? 'bg-surface-container text-on-primary-container' : 'bg-surface-container-lowest text-on-surface-variant'}`}>
              Add Product
            </Link>
            <Link
              href={edit ? `/admin/products/${product!.id}/edit` : '/admin/products'}
              className={`px-3 py-1.5 border-l border-outline-variant text-label-md ${edit ? 'bg-surface-container text-on-primary-container' : 'bg-surface-container-lowest text-on-surface-variant'}`}
            >
              Edit Product
            </Link>
          </div>
        }
      />
      <main className="flex-1 p-4 md:p-8 max-w-[1200px] w-full mx-auto flex flex-col gap-6">
        {feedback && (
          <div
            role="status"
            className={`p-4 rounded-sm border flex items-center gap-2.5 ${
              feedback.ok ? 'border-outline bg-surface-container text-on-primary-container' : 'border-error bg-surface-container-lowest text-error'
            }`}
          >
            <Icon name={feedback.ok ? 'check_circle' : 'error_outline'} className={feedback.ok ? 'text-primary' : 'text-error'} />
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 flex flex-col gap-6">
            <section className={card}>
              <h2 className={cardTitle}>Basic Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="text-label-md text-on-surface">Product Name *</span>
                  <input name="name" type="text" required defaultValue={product?.name} className={field} />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-on-surface">Product SKU *</span>
                  <input name="sku" type="text" required defaultValue={product?.sku} className={field} />
                </label>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-on-surface flex items-center justify-between">
                  Brand *
                  <Link href="/admin/brands?new=1" className="text-label-sm text-primary hover:underline normal-case">+ New brand</Link>
                </span>
                <select name="brand" required defaultValue={product?.brand ?? presetBrand ?? ''} className={field}>
                  <option value="" disabled>Choose a brand…</option>
                  {[...new Set([...brands, ...(product?.brand ? [product.brand] : [])])].map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-on-surface">Short Description</span>
                <input name="shortDesc" type="text" defaultValue={product?.shortDesc} className={field} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-on-surface">Full Description</span>
                <textarea name="description" rows={3} defaultValue={product?.description} className={field} />
              </label>
            </section>

            <section className={card}>
              <h2 className={cardTitle}>Pricing (EGP)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-on-surface">Selling Price (EGP) *</span>
                  <input name="price" type="number" min={1} step={1} required defaultValue={product?.price} className={`${field} tabular-nums`} />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-on-surface">Original Price (Optional, EGP)</span>
                  <input name="origPrice" type="number" min={0} step={1} defaultValue={product?.origPrice ?? ''} className={`${field} tabular-nums`} />
                </label>
              </div>
            </section>

            <section className={card}>
              <h2 className={cardTitle}>Product Images</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-label-md text-on-surface">Main Product Image</span>
                  <div className="border border-outline-variant rounded-sm p-3 bg-surface flex items-center gap-3">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={image} alt="Main preview" className="w-20 h-20 rounded-sm object-cover border border-outline-variant" />
                    ) : (
                      <div className="w-20 h-20 rounded-sm border border-dashed border-outline bg-surface-container-low flex items-center justify-center text-primary">
                        <Icon name="image" className="text-title-md" />
                      </div>
                    )}
                    <div className="flex flex-col gap-1.5">
                      <button type="button" disabled={uploading} onClick={() => mainInput.current?.click()} className="px-3 py-1.5 bg-surface-container text-on-primary-container border border-outline rounded-sm text-label-md disabled:opacity-60">
                        {uploading ? 'Uploading…' : image ? 'Replace Image' : 'Upload Image'}
                      </button>
                      {image && (
                        <button type="button" onClick={() => setImage('')} className="text-left text-label-sm text-error hover:underline">
                          Remove Image
                        </button>
                      )}
                      <input ref={mainInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { pick(e.target.files?.[0], 'main'); e.target.value = ''; }} />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-label-md text-on-surface">Additional Images</span>
                  <div className="border border-dashed border-outline rounded-sm p-3 bg-surface-container-low flex flex-wrap items-center gap-3">
                    {images.map((u, i) => (
                      <div key={u} className="relative group">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={u} alt={`Additional ${i + 1}`} className="w-16 h-16 rounded-sm object-cover border border-outline-variant" />
                        <button
                          type="button"
                          aria-label="Remove image"
                          onClick={() => setImages((a) => a.filter((x) => x !== u))}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-error text-on-error flex items-center justify-center"
                        >
                          <Icon name="close" className="text-[12px]" />
                        </button>
                      </div>
                    ))}
                    {images.length < 8 && (
                      <button type="button" aria-label="Add image" onClick={() => extraInput.current?.click()} className="w-16 h-16 border border-dashed border-outline rounded-sm flex items-center justify-center text-primary hover:bg-surface-container">
                        <Icon name="add_photo_alternate" className="text-title-md" />
                      </button>
                    )}
                    <input ref={extraInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { pick(e.target.files?.[0], 'extra'); e.target.value = ''; }} />
                  </div>
                </div>
              </div>
            </section>

            <section className={card}>
              <div className="flex items-center justify-between border-b border-outline-variant pb-3">
                <h2 className="font-headline text-headline-sm text-on-surface">Lens Information</h2>
                <span className="text-body-sm text-on-surface-variant">Optional &amp; editable</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(
                  [
                    ['lensType', 'Lens Type', product?.lensType],
                    ['material', 'Material', product?.material],
                    ['duration', 'Wear Duration', product?.duration],
                    ['diameter', 'Diameter', product?.diameter],
                    ['baseCurve', 'Base Curve', product?.baseCurve],
                    ['waterContent', 'Water Content', product?.waterContent],
                    ['vision', 'Vision', product?.vision],
                    ['effect', 'Effect', product?.effect],
                  ] as const
                ).map(([name, label, value]) => (
                  <label key={name} className="flex flex-col gap-1.5">
                    <span className="text-label-md text-on-surface">{label}</span>
                    <input name={name} type="text" defaultValue={value ?? (name === 'lensType' ? 'Soft Colored Cosmetic' : '')} className={`${field} !py-2`} />
                  </label>
                ))}
                <label className="flex flex-col gap-1.5 sm:col-span-3">
                  <span className="text-label-md text-on-surface">Prescription Powers</span>
                  <input name="powers" type="text" defaultValue={product?.powers ?? 'Plano (0.00)'} className={`${field} !py-2`} />
                </label>
              </div>
            </section>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-6">
            <section className={card}>
              <h2 className={cardTitle}>Collection</h2>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-on-surface">Select Existing Collection</span>
                <select name="collectionId" defaultValue={product?.collectionId ?? ''} className={field}>
                  <option value="">No collection</option>
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </label>
              <Link href="/admin/collections?new=1" className="text-label-md text-primary hover:underline inline-flex items-center gap-1">
                <Icon name="add" className="text-body-md" />
                <span>Create New Collection</span>
              </Link>
              <label className="flex flex-col gap-1.5 pt-2 border-t border-outline-variant">
                <span className="text-label-md text-on-surface">Color Family (Shop by Color)</span>
                <select name="color" defaultValue={product?.color ?? 'Hazel'} className={field}>
                  {COLOR_FAMILIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                  <option value="">None (makeup / accessories)</option>
                </select>
              </label>
            </section>

            <section className={card}>
              <h2 className={cardTitle}>Product Status</h2>
              <select name="status" defaultValue={product?.status ?? 'Draft'} className={field}>
                {PRODUCT_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <label className="flex items-center gap-2.5 text-body-md cursor-pointer">
                <input name="bestSeller" type="checkbox" defaultChecked={product?.bestSeller} className="text-primary focus:ring-primary border-outline rounded-sm" />
                <span>Show as Best Seller</span>
              </label>
              <div className="pt-2 border-t border-outline-variant flex items-center justify-between">
                <span className="text-body-sm text-on-surface-variant">Assigned Shades: {product?.variants.length ?? 0}</span>
                {edit ? (
                  <Link href={`/admin/products/${product!.id}/shades`} className="text-label-md text-primary hover:underline">Assign Shades</Link>
                ) : (
                  <span className="text-body-sm text-on-surface-variant">Save first, then assign</span>
                )}
              </div>
            </section>

            <div className="flex flex-col gap-3">
              <button type="submit" disabled={pending || uploading} className="w-full py-3.5 bg-primary text-on-primary rounded-sm hover:bg-charcoal text-label-lg uppercase tracking-wider transition-colors disabled:opacity-60">
                {pending ? 'Saving…' : edit ? 'Save Product Changes' : 'Create Product'}
              </button>
              <Link href="/admin/products" className="w-full py-3 bg-surface-container-lowest text-on-surface text-center rounded-sm border border-outline-variant hover:border-primary text-label-lg uppercase tracking-wider">
                Cancel
              </Link>
            </div>
          </div>
        </form>
      </main>
    </>
  );
}
