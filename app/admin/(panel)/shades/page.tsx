import { ShadesAdmin } from '@/components/admin/ShadesAdmin';
import { listBrandDefaults, listShades } from '@/lib/queries';

export default async function ShadesPage({ searchParams }: { searchParams: Promise<{ new?: string; brand?: string }> }) {
  const { new: n, brand } = await searchParams;
  const [shades, brands] = await Promise.all([listShades(), listBrandDefaults()]);
  return <ShadesAdmin shades={shades} brands={brands} openNew={n === '1'} presetBrand={brand} />;
}
