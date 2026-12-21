import { ProductForm } from '@/components/admin/ProductForm';
import { listBrandNames, listCollections } from '@/lib/queries';

export default async function NewProductPage({ searchParams }: { searchParams: Promise<{ brand?: string }> }) {
  const { brand } = await searchParams;
  const [collections, brands] = await Promise.all([listCollections(), listBrandNames()]);
  return <ProductForm product={null} collections={collections} brands={brands} presetBrand={brand} />;
}
