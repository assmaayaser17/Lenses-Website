import type { Metadata } from 'next';
import { ColorExplorer } from '@/components/store/ColorExplorer';
import { CompactFooter } from '@/components/store/Footer';
import { colorStats } from '@/lib/colors';
import { isLensBrand } from '@/lib/config';
import { listStoreProducts } from '@/lib/queries';

export const metadata: Metadata = { title: 'Shop by Color — Lenses Shama' };

export default async function ShopByColorPage({ searchParams }: { searchParams: Promise<{ color?: string }> }) {
  const { color } = await searchParams;
  const products = (await listStoreProducts()).filter((p) => isLensBrand(p.brand));
  const families = colorStats(products);
  // Open on the requested color if we stock it, otherwise on the color with the most lenses.
  const top = [...families].sort((a, b) => b.count - a.count)[0];
  const initial = (families.find((c) => c.name.toLowerCase() === (color ?? '').toLowerCase()) ?? top)?.name ?? 'Hazel';
  return (
    <>
      <ColorExplorer products={products} initial={initial} />
      <CompactFooter />
    </>
  );
}
