import { ProductsAdmin } from '@/components/admin/ProductsAdmin';
import { listAdminProducts, listCollections } from '@/lib/queries';

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <ProductsAdmin products={await listAdminProducts()} collections={await listCollections()} initialQuery={q ?? ''} />;
}
