import { notFound } from 'next/navigation';
import { AdminTopbar } from '@/components/admin/AdminTopbar';
import { OrderStatusSelect } from '@/components/admin/OrderStatusSelect';
import { fmtEGP } from '@/lib/config';
import { formatWhen, getOrder } from '@/lib/queries';

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const o = await getOrder(Number(id));
  if (!o) notFound();
  return (
    <>
      <AdminTopbar back="/admin/orders" hideMenuButton title={`Order ${o.number}`} crumbs={[{ label: 'Orders', href: '/admin/orders' }, { label: o.number }]} />
      <main className="flex-1 p-4 md:p-8 max-w-[1100px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-sm p-6 flex flex-col gap-4">
          <h2 className="font-headline text-headline-sm border-b border-outline-variant pb-3">Items</h2>
          <div className="divide-y divide-outline-variant">
            {o.items.map((i) => (
              <div key={i.id} className="py-3 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.image} alt={i.name} className="w-14 h-14 object-cover rounded-sm border border-outline-variant" />
                <div className="flex-1">
                  <p className="text-body-md">{i.name}</p>
                  <p className="text-body-sm text-on-surface-variant">{i.brand} • {i.shade} • Qty {i.qty}</p>
                </div>
                <span className="tabular-nums">{fmtEGP(i.price * i.qty)}</span>
              </div>
            ))}
          </div>
          <dl className="border-t border-outline-variant pt-3 text-body-md flex flex-col gap-1">
            <div className="flex justify-between"><dt className="text-on-surface-variant">Subtotal</dt><dd className="tabular-nums">{fmtEGP(o.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-on-surface-variant">Shipping</dt><dd className="tabular-nums">{o.shipping ? fmtEGP(o.shipping) : 'Free'}</dd></div>
            <div className="flex justify-between font-headline text-headline-sm"><dt>Total</dt><dd className="tabular-nums">{fmtEGP(o.total)}</dd></div>
          </dl>
        </section>
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-6 flex flex-col gap-3">
            <h2 className="font-headline text-headline-sm border-b border-outline-variant pb-3">Status</h2>
            <OrderStatusSelect id={o.id} status={o.status} />
            <p className="text-body-sm text-on-surface-variant">Placed {formatWhen(o.createdAt)} • {o.paymentMethod === 'whatsapp' ? 'WhatsApp' : o.paymentMethod}</p>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-sm p-6 flex flex-col gap-1 text-body-md">
            <h2 className="font-headline text-headline-sm border-b border-outline-variant pb-3 mb-2">Customer</h2>
            <p>{o.customerName}</p>
            <a href={`tel:${o.phone}`} className="text-primary hover:underline">{o.phone}</a>
            <p className="text-on-surface-variant">{o.address}, {o.district}, {o.city}</p>
          </div>
        </aside>
      </main>
    </>
  );
}
