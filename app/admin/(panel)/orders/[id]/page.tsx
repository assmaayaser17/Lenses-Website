import { notFound } from 'next/navigation';
import { AdminTopbar } from '@/components/admin/AdminTopbar';
import { OrderEditor } from '@/components/admin/OrderEditor';
import { OrderNextStep } from '@/components/admin/OrderNextStep';
import { OrderStatusSelect } from '@/components/admin/OrderStatusSelect';
import { formatWhen, getOrder, listOrderableVariants } from '@/lib/queries';

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [o, variants] = await Promise.all([getOrder(Number(id)), listOrderableVariants()]);
  if (!o) notFound();
  const fromSite = !o.customerName && !o.phone;
  return (
    <>
      <AdminTopbar back="/admin/orders" hideMenuButton title={`Order ${o.number}`} crumbs={[{ label: 'Orders', href: '/admin/orders' }, { label: o.number }]} />
      <main className="flex-1 p-4 md:p-8 max-w-[1100px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <OrderEditor
            key={`${o.id}-${o.status}-${o.total}`}
            variants={variants}
            order={{
              id: o.id,
              number: o.number,
              status: o.status,
              zone: o.city,
              customerName: o.customerName,
              phone: o.phone,
              address: [o.address, o.district].filter(Boolean).join(', '),
              notes: o.notes,
              lines: o.items
                .filter((i) => i.variant_id)
                .map((i) => ({ variantId: i.variant_id!, name: i.name, brand: i.brand, shade: i.shade, image: i.image, price: i.price, qty: i.qty })),
            }}
          />
        </div>
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-6 flex flex-col gap-3">
            <h2 className="font-headline text-headline-sm border-b border-outline-variant pb-3">Status</h2>
            <OrderNextStep id={o.id} number={o.number} status={o.status} full />
            <OrderStatusSelect id={o.id} status={o.status} />
            <p className="text-body-sm text-on-surface-variant">Placed {formatWhen(o.createdAt)}</p>
          </div>
          <div className="bg-surface-container-low border border-outline-variant rounded-sm p-5 flex flex-col gap-2 text-body-sm text-on-surface-variant">
            <p className="text-title-md text-on-surface">How it works</p>
            {fromSite && <p>This order came from the website. Find it in WhatsApp by its number <strong className="text-on-surface">{o.number}</strong>, then fill in the customer&apos;s details.</p>}
            <p><strong className="text-on-surface">Pending</strong> — not confirmed yet; stock is not touched. When the customer buys, tap <strong className="text-on-surface">Customer Bought</strong>.</p>
            <p><strong className="text-on-surface">Confirmed / Shipped / Delivered</strong> — the items are taken out of stock.</p>
            <p><strong className="text-on-surface">Cancelled</strong> — the items go back into stock.</p>
          </div>
        </aside>
      </main>
    </>
  );
}
