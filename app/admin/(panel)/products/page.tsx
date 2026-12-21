import { ProductsAdmin } from '@/components/admin/ProductsAdmin';
import { isLensBrand } from '@/lib/config';
import { listAdminProducts, listCollections } from '@/lib/queries';

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  // Makeup and lens cases have their own page (Makeup & Cases).
  const products = (await listAdminProducts()).filter((p) => isLensBrand(p.brand));
  return <ProductsAdmin products={products} collections={await listCollections()} initialQuery={q ?? ''} />;
}
