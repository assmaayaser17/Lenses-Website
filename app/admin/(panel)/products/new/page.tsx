import { ProductForm } from '@/components/admin/ProductForm';
import { listCollections } from '@/lib/queries';

export default async function NewProductPage() {
  return <ProductForm product={null} collections={await listCollections()} />;
}
