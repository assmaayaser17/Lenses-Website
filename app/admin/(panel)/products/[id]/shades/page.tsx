import { notFound } from 'next/navigation';
import { VariantsAdmin } from '@/components/admin/VariantsAdmin';
import { getProductById, listAdminProducts, listShades, listVariants } from '@/lib/queries';

export default async function ProductShadesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProductById(Number(id));
  if (!product) notFound();
  return <VariantsAdmin product={product} variants={await listVariants(product.id)} allProducts={await listAdminProducts()} shades={await listShades()} />;
}
