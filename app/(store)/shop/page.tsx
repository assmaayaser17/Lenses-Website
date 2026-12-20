import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CompactFooter } from '@/components/store/Footer';
import { ShopCatalog } from '@/components/store/ShopCatalog';
import { listActiveCollections, listBrands, listStoreProducts } from '@/lib/queries';

export const metadata: Metadata = { title: 'Shop All Products — Lenses Shama' };

export default async function ShopPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const params = Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : v ?? '']));
  const collection = params.collection;
  const collections = (await listActiveCollections()).map((c) => ({ slug: c.slug, name: c.name }));
  const wanted = (collection ?? '').toLowerCase();
  const initial = collections.find((c) => c.slug === wanted)?.slug ?? 'All';

  return (
    <>
      <Suspense fallback={<main className="flex-1" />}>
        <ShopCatalog products={await listStoreProducts()} brands={await listBrands()} collections={collections} initialCollection={initial} params={params} />
      </Suspense>
      <CompactFooter />
    </>
  );
}
