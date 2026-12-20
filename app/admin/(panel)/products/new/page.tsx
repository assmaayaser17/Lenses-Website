import { ProductForm } from '@/components/admin/ProductForm';
import { listCollections } from '@/lib/queries';

export default function NewProductPage() {
  return <ProductForm product={null} collections={listCollections()} />;
}
