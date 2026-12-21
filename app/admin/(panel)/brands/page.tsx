import { BrandsAdmin } from '@/components/admin/BrandsAdmin';
import { listAdminBrands } from '@/lib/queries';

export default async function BrandsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { new: n } = await searchParams;
  return <BrandsAdmin brands={await listAdminBrands()} openNew={n === '1'} />;
}
