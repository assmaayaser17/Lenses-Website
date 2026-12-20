import { CollectionsAdmin } from '@/components/admin/CollectionsAdmin';
import { listAdminProducts, listCollections } from '@/lib/queries';

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { new: n } = await searchParams;
  return <CollectionsAdmin collections={await listCollections()} products={await listAdminProducts()} openNew={n === '1'} />;
}
