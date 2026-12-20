import { notFound } from 'next/navigation';
import { VariantsAdmin } from '@/components/admin/VariantsAdmin';
import { getProductById, listAdminProducts, listShades, listVariants } from '@/lib/queries';

export default async function ProductShadesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = getProductById(Number(id));
  if (!product) notFound();
  return <VariantsAdmin product={product} variants={listVariants(product.id)} allProducts={listAdminProducts()} shades={listShades()} />;
}
