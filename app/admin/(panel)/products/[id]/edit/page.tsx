import { notFound } from 'next/navigation';
import { ProductForm } from '@/components/admin/ProductForm';
import { getProductById, listBrandNames, listCollections } from '@/lib/queries';

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const { created } = await searchParams;
  const product = await getProductById(Number(id));
  if (!product) notFound();
  return <ProductForm key={product.id} product={product} collections={await listCollections()} brands={await listBrandNames()} created={!!created} />;
}
