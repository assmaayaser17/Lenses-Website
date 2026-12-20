import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdminTopbar } from '@/components/admin/AdminTopbar';
import { DeleteProductButton } from '@/components/admin/DeleteProductButton';
import { StatusBadge } from '@/components/admin/ui';
import { fmtEGP } from '@/lib/config';
import { getProductById } from '@/lib/queries';

export default async function AdminProductDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProductById(Number(id));
  if (!p) notFound();
  const thumbs = [...p.variants.map((v) => ({ src: v.image, alt: v.shadeName })), ...p.images.map((i) => ({ src: i.url, alt: 'Additional image' }))].slice(0, 6);

  return (
    <>
      <AdminTopbar
        back="/admin/products"
        title={p.name}
        crumbs={[{ label: 'Products', href: '/admin/products' }, { label: p.name }]}
        actions={
          <div className="flex items-center gap-3">
            <DeleteProductButton id={p.id} name={p.name} shades={p.variants.length} />
            <Link href={`/admin/products/${p.id}/edit`} className="px-4 py-2.5 bg-primary text-on-primary rounded-sm text-label-md uppercase tracking-wider hover:bg-charcoal transition-colors">
              Edit Product
            </Link>
          </div>
        }
        hideMenuButton
      />
      <main className="flex-1 p-4 md:p-8 max-w-[1280px] w-full mx-auto flex flex-col gap-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-sm p-6 flex flex-col gap-4">
            <div className="aspect-[4/3] bg-surface-container-low rounded-sm overflow-hidden border border-outline-variant">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
            </div>
            {thumbs.length > 0 && (
              <div className="grid grid-cols-3 gap-3">
                {thumbs.map((t, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={t.src} alt={t.alt} className={`aspect-square rounded-sm object-cover border ${t.src === p.image ? 'border-primary' : 'border-outline-variant'}`} />
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-6 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-4 border-b border-outline-variant pb-4">
                <div>
                  <p className="text-label-md uppercase tracking-widest text-primary">
                    {p.brand}
                    {p.collectionName ? ` • ${p.collectionName}` : ''}
                  </p>
                  <h2 className="font-headline text-headline-md text-on-surface mt-1">{p.name}</h2>
                  <p className="text-label-sm text-on-surface-variant mt-1">SKU: {p.sku}</p>
                </div>
                <span className="shrink-0"><StatusBadge status={p.status} /></span>
              </div>
              <div className="flex items-baseline gap-4">
                <span className="font-headline text-headline-md text-on-surface tabular-nums">{fmtEGP(p.price)}</span>
                {p.origPrice && <span className="text-body-lg text-on-surface-variant line-through tabular-nums">{fmtEGP(p.origPrice)}</span>}
              </div>
              <p className="text-body-md text-on-surface-variant">{p.description || p.shortDesc}</p>
              <div className="flex flex-wrap gap-2 text-body-sm text-on-surface-variant">
                <span className="px-2 py-0.5 bg-surface-container-low border border-outline-variant rounded-sm">{p.color} family</span>
                {p.bestSeller && <span className="px-2 py-0.5 bg-surface-container text-on-primary-container border border-outline rounded-sm">Best Seller</span>}
                <Link href={`/product/${p.slug}`} target="_blank" className="text-primary hover:underline ml-1">View on storefront ↗</Link>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-outline-variant pb-3">
                <h3 className="font-headline text-headline-sm text-on-surface">Available Shades ({p.variants.length})</h3>
                <Link href={`/admin/products/${p.id}/shades`} className="text-label-md uppercase tracking-wider text-primary hover:underline">Manage Shades</Link>
              </div>
              {p.variants.length === 0 ? (
                <p className="text-body-md text-on-surface-variant">No shades assigned yet.</p>
              ) : (
                <div className="divide-y divide-outline-variant">
                  {p.variants.map((v) => (
                    <div key={v.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={v.image} alt={v.shadeName} className="w-11 h-11 rounded-sm object-cover border border-outline-variant" />
                        <div>
                          <p className="text-body-md text-on-surface">{v.shadeName}</p>
                          <p className="text-label-sm text-on-surface-variant">{v.sku} • {v.stock} in stock</p>
                        </div>
                      </div>
                      <span className={`text-body-sm ${v.available ? 'text-success' : 'text-error'}`}>{v.available ? 'Available' : 'Out of Stock'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
