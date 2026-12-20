'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { deleteProduct } from '@/lib/actions/admin';
import { fmtEGP } from '@/lib/config';
import type { Collection, ProductCard } from '@/lib/queries';
import { AdminTopbar, btnPrimary } from './AdminTopbar';
import { ConfirmDelete, StatusBadge, Toast } from './ui';
import { Icon } from '@/components/ui/Icon';

const sel = 'px-3 py-2 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md';

export function ProductsAdmin({ products, collections, initialQuery }: { products: ProductCard[]; collections: Collection[]; initialQuery: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);
  const [col, setCol] = useState('All');
  const [status, setStatus] = useState('All');
  const [sort, setSort] = useState('default');
  const [pending, setPending] = useState<ProductCard | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);
  const [busy, startTransition] = useTransition();

  const list = useMemo(() => {
    const ql = q.toLowerCase();
    const out = products.filter(
      (p) =>
        (col === 'All' || String(p.collectionId) === col) &&
        (status === 'All' || p.status === status) &&
        (!ql || p.name.toLowerCase().includes(ql) || p.brand.toLowerCase().includes(ql) || p.sku.toLowerCase().includes(ql)),
    );
    if (sort === 'price-asc') out.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') out.sort((a, b) => b.price - a.price);
    if (sort === 'name-asc') out.sort((a, b) => a.name.localeCompare(b.name));
    return out;
  }, [products, q, col, status, sort]);

  return (
    <>
      <AdminTopbar
        title="Products"
        crumbs={[{ label: 'Dashboard', href: '/admin' }, { label: 'Products' }]}
        search={{ placeholder: 'Search products...', value: q, onChange: setQ }}
        actions={
          <Link href="/admin/products/new" className={btnPrimary}>
            <Icon name="add" className="text-body-lg" />
            <span>Add New Product</span>
          </Link>
        }
      />
      <main className="flex-1 p-4 md:p-8 max-w-[1360px] w-full mx-auto flex flex-col gap-6">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <select value={col} onChange={(e) => setCol(e.target.value)} className={sel}>
              <option value="All">All Collections</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={sel}>
              <option value="All">All Availability</option>
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className={sel}>
            <option value="default">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name-asc">Name: A to Z</option>
          </select>
        </div>

        <Toast text={toast?.text ?? null} tone={toast?.tone} onClose={() => setToast(null)} />

        <section className="bg-surface-container-lowest border border-outline-variant rounded-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-label-md uppercase tracking-wider text-on-surface-variant">
                  <th className="px-5 py-3.5 font-normal">Product</th>
                  <th className="px-5 py-3.5 font-normal">Brand</th>
                  <th className="px-5 py-3.5 font-normal">Collection</th>
                  <th className="px-5 py-3.5 font-normal">Available Shades</th>
                  <th className="px-5 py-3.5 font-normal">Price (EGP)</th>
                  <th className="px-5 py-3.5 font-normal">Availability</th>
                  <th className="px-5 py-3.5 font-normal text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant text-body-md">
                {list.map((p) => (
                  <tr key={p.id} className="hover:bg-surface-container-low/50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.image} alt={p.name} className="w-11 h-11 rounded-sm object-cover border border-outline-variant shrink-0" />
                        <Link href={`/admin/products/${p.id}`} className="text-on-surface hover:text-primary">{p.name}</Link>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-on-surface-variant">{p.brand}</td>
                    <td className="px-5 py-3">{p.collectionName?.replace(/ Collection$/, '') ?? '—'}</td>
                    <td className="px-5 py-3 tabular-nums">
                      <Link href={`/admin/products/${p.id}/shades`} className="text-primary hover:underline">{p.totalShades} shade{p.totalShades === 1 ? '' : 's'}</Link>
                    </td>
                    <td className="px-5 py-3 tabular-nums">{fmtEGP(p.price)}</td>
                    <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link href={`/admin/products/${p.id}`} className="text-label-md text-on-surface-variant hover:text-primary">View</Link>
                        <Link href={`/admin/products/${p.id}/edit`} className="text-label-md text-primary hover:underline">Edit</Link>
                        <button type="button" onClick={() => setPending(p)} className="text-label-md text-error hover:underline">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {list.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-on-surface-variant">No products match your filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <ConfirmDelete
        icon
        open={!!pending}
        busy={busy}
        title="Delete Product?"
        message={`Warning: Deleting "${pending?.name}" will remove it from the storefront and unlink all of its assigned shade variants.`}
        onCancel={() => setPending(null)}
        onConfirm={() =>
          startTransition(async () => {
            const res = await deleteProduct(pending!.id);
            setToast(res.ok ? { text: `"${pending!.name}" deleted.`, tone: 'ok' } : { text: res.error, tone: 'error' });
            setPending(null);
            router.refresh();
          })
        }
      />
    </>
  );
}
