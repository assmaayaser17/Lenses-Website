import { AdminTopbar } from '@/components/admin/AdminTopbar';
import { OrderEditor } from '@/components/admin/OrderEditor';
import { listOrderableVariants } from '@/lib/queries';

export default async function NewOrderPage() {
  const variants = await listOrderableVariants();
  return (
    <>
      <AdminTopbar back="/admin/orders" hideMenuButton title="New Order" crumbs={[{ label: 'Orders', href: '/admin/orders' }, { label: 'New Order' }]} />
      <main className="flex-1 p-4 md:p-8 max-w-[900px] w-full mx-auto">
        <OrderEditor variants={variants} />
      </main>
    </>
  );
}
