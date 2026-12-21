import Link from 'next/link';
import { AdminTopbar } from '@/components/admin/AdminTopbar';
import { Icon } from '@/components/ui/Icon';
import { fmtEGP } from '@/lib/config';
import { formatWhen, getAdminStats, listRecentlyAdded, listRecentlyUpdated } from '@/lib/queries';

export default async function AdminOverview() {
  const s = await getAdminStats();
  const added = await listRecentlyAdded(3);
  const updated = await listRecentlyUpdated(3);

  return (
    <>
      <AdminTopbar title="Overview" crumbs={[{ label: 'Dashboard' }, { label: 'Overview' }]} searchGo={{ placeholder: 'Search products, shades...', href: '/admin/products' }} />
      <main className="flex-1 p-4 md:p-8 max-w-[1360px] w-full mx-auto flex flex-col gap-6">
        {/* Quick Actions */}
        <section className="bg-surface-container-low border border-outline-variant rounded-sm p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-16">
          <div className="max-w-md">
            <p className="text-label-md uppercase tracking-widest text-primary mb-1.5">Lenses Shama Storefront</p>
            <p className="text-body-md text-on-surface">Manage your lenses, collections, shades, makeup and lens cases shown on your website.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0 lg:w-[460px] [&>a]:justify-center [&>a]:whitespace-nowrap">
            <Link href="/admin/products/new" className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded-sm border border-primary hover:bg-charcoal hover:border-charcoal transition-colors">
              <Icon name="add" className="text-body-lg" />
              <span className="text-label-md uppercase tracking-wider">Add New Product</span>
            </Link>
            <Link href="/admin/collections?new=1" className="inline-flex items-center gap-2 px-4 py-2.5 bg-surface-container-lowest text-on-surface rounded-sm border border-outline hover:border-primary transition-colors">
              <Icon name="add" className="text-body-lg" />
              <span className="text-label-md uppercase tracking-wider">Add New Collection</span>
            </Link>
            <Link href="/admin/shades?new=1" className="inline-flex items-center gap-2 px-4 py-2.5 bg-surface-container-lowest text-on-surface rounded-sm border border-outline hover:border-primary transition-colors">
              <Icon name="add" className="text-body-lg" />
              <span className="text-label-md uppercase tracking-wider">Add New Shade</span>
            </Link>
            <Link href="/admin/extras?new=1" className="inline-flex items-center gap-2 px-4 py-2.5 bg-surface-container-lowest text-on-surface rounded-sm border border-outline hover:border-primary transition-colors">
              <Icon name="add" className="text-body-lg" />
              <span className="text-label-md uppercase tracking-wider">Add Makeup / Case</span>
            </Link>
          </div>
        </section>

        {/* Summary cards */}
        <section aria-label="Catalog Summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link href="/admin/products" className="bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-sm p-5 flex flex-col justify-between gap-2 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-label-md uppercase tracking-wider text-on-surface-variant">Total Products</span>
              <Icon name="inventory_2" className="text-title-md text-primary" />
            </div>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums">{s.products}</p>
            <p className="text-body-sm text-on-surface-variant">{s.activeProducts} active on storefront catalog</p>
          </Link>
          <Link href="/admin/collections" className="bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-sm p-5 flex flex-col justify-between gap-2 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-label-md uppercase tracking-wider text-on-surface-variant">Total Collections</span>
              <Icon name="auto_awesome_mosaic" className="text-title-md text-primary" />
            </div>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums">{s.collections}</p>
            <p className="text-body-sm text-on-surface-variant truncate">{s.collectionNames.join(', ') || '—'}</p>
          </Link>
          <Link href="/admin/shades" className="bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-sm p-5 flex flex-col justify-between gap-2 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-label-md uppercase tracking-wider text-on-surface-variant">Total Lens Shades</span>
              <Icon name="visibility" className="text-title-md text-primary" />
            </div>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums">{s.shades}</p>
            <p className="text-body-sm text-on-surface-variant">Reusable eye close-up shades</p>
          </Link>
          <Link
            href={updated.find((u) => u.variantsOut > 0) ? `/admin/products/${updated.find((u) => u.variantsOut > 0)!.id}/shades` : '/admin/products'}
            className="bg-surface-container border border-outline hover:border-primary rounded-sm p-5 flex flex-col justify-between gap-2 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-label-md uppercase tracking-wider text-on-primary-container">Out of Stock Variants</span>
              <Icon name="error_outline" className="text-title-md text-error" />
            </div>
            <p className="font-headline text-headline-lg text-on-primary-container tabular-nums">{s.outOfStockVariants}</p>
            <p className="text-body-sm text-on-primary-container">Click to update variant status</p>
          </Link>
        </section>

        {s.orders > 0 && (
          <Link href="/admin/orders" className="bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-sm p-5 flex items-center justify-between gap-4 transition-colors">
            <div className="flex items-center gap-3">
              <Icon name="receipt_long" className="text-title-md text-primary" />
              <div>
                <p className="text-body-md text-on-surface">
                  {s.pendingOrders} pending order{s.pendingOrders === 1 ? '' : 's'}
                </p>
                <p className="text-body-sm text-on-surface-variant">{s.orders} orders in total — review and confirm new orders</p>
              </div>
            </div>
            <span className="text-label-md uppercase tracking-wider text-primary">View Orders</span>
          </Link>
        )}

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recently Added */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 className="font-headline text-headline-sm text-on-surface">Recently Added Products</h2>
              <Link href="/admin/products" className="text-label-md uppercase tracking-wider text-primary hover:underline">View All</Link>
            </div>
            <div className="divide-y divide-outline-variant">
              {added.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image} alt={p.name} className="w-12 h-12 rounded-sm object-cover border border-outline-variant shrink-0" />
                    <div className="min-w-0">
                      <Link href={`/admin/products/${p.id}`} className="text-body-md text-on-surface hover:text-primary truncate block">{p.name}</Link>
                      <p className="text-body-sm text-on-surface-variant">
                        {p.brand} • {p.collectionName ?? 'No collection'} • {p.totalShades} shade{p.totalShades === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-body-md tabular-nums">{fmtEGP(p.price)}</span>
                    <Link href={`/admin/products/${p.id}/edit`} className="text-label-md text-primary hover:underline">Edit</Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recently Updated */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 className="font-headline text-headline-sm text-on-surface">Recently Updated Products</h2>
              <Link href="/admin/products" className="text-label-md uppercase tracking-wider text-primary hover:underline">Assign Shades</Link>
            </div>
            <div className="divide-y divide-outline-variant">
              {updated.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image} alt={p.name} className="w-12 h-12 rounded-sm object-cover border border-outline-variant shrink-0" />
                    <div className="min-w-0">
                      <Link href={`/admin/products/${p.id}`} className="text-body-md text-on-surface hover:text-primary truncate block">{p.name}</Link>
                      <p className="text-body-sm text-on-surface-variant">
                        {p.lastChange || 'Updated'} • {formatWhen(p.updatedAt)}
                      </p>
                    </div>
                  </div>
                  {p.variantsOut > 0 ? (
                    <span className="px-2.5 py-0.5 bg-error text-on-error rounded-sm text-label-sm uppercase shrink-0">{p.variantsOut} Variant{p.variantsOut === 1 ? '' : 's'} Out</span>
                  ) : (
                    <span className="px-2.5 py-0.5 bg-surface-container text-on-primary-container border border-outline rounded-sm text-label-sm uppercase shrink-0">{p.status}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
