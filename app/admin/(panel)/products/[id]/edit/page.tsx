import { notFound } from 'next/navigation';
import { ProductForm } from '@/components/admin/ProductForm';
import { getProductById, listCollections } from '@/lib/queries';

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const { created } = await searchParams;
  const product = getProductById(Number(id));
  if (!product) notFound();
  return <ProductForm key={product.id} product={product} collections={listCollections()} created={!!created} />;
}
