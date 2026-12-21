import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { OrderNextStep } from '@/components/admin/OrderNextStep';
import { AdminTopbar } from '@/components/admin/AdminTopbar';
import { fmtEGP } from '@/lib/config';
import { formatWhen, listOrders } from '@/lib/queries';

export default async function OrdersPage() {
  const orders = await listOrders();
  return (
    <>
      <AdminTopbar
        title="Orders"
        crumbs={[{ label: 'Dashboard', href: '/admin' }, { label: 'Orders' }]}
        actions={
          <Link href="/admin/orders/new" className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-sm text-label-md uppercase">
            <Icon name="add" className="text-body-lg" />
            New Order
          </Link>
        }
      />
      <main className="flex-1 p-4 md:p-8 max-w-[1280px] w-full mx-auto">
        <section className="bg-surface-container-lowest border border-outline-variant rounded-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant text-label-md uppercase tracking-wider text-on-surface-variant">
                <th className="px-5 py-3.5 font-normal">Order</th>
                <th className="px-5 py-3.5 font-normal">Customer</th>
                <th className="px-5 py-3.5 font-normal">Region</th>
                <th className="px-5 py-3.5 font-normal">Items</th>
                <th className="px-5 py-3.5 font-normal">Total</th>
                <th className="px-5 py-3.5 font-normal">Status</th>
                <th className="px-5 py-3.5 font-normal">Placed</th>
                <th className="px-5 py-3.5 font-normal">Next Step</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant text-body-md">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-surface-container-low/50 [&>td]:whitespace-nowrap">
                  <td className="px-5 py-3"><Link href={`/admin/orders/${o.id}`} className="text-primary hover:underline tabular-nums">{o.number}</Link></td>
                  <td className="px-5 py-3">
                    {o.customerName || o.phone ? (
                      <>
                        {o.customerName}
                        <div className="text-body-sm text-on-surface-variant">{o.phone}</div>
                      </>
                    ) : (
                      <span className="text-body-sm text-on-surface-variant">From website — add details</span>
                    )}
                  </td>
                  <td className="px-5 py-3">{o.city}</td>
                  <td className="px-5 py-3 tabular-nums">{o.itemCount}</td>
                  <td className="px-5 py-3 tabular-nums">{fmtEGP(o.total)}</td>
                  <td className="px-5 py-3"><span className="px-2.5 py-0.5 bg-surface-container text-on-primary-container border border-outline rounded-sm text-label-sm uppercase">{o.status}</span></td>
                  <td className="px-5 py-3 text-on-surface-variant">{formatWhen(o.createdAt)}</td>
                  <td className="px-5 py-3"><OrderNextStep id={o.id} number={o.number} status={o.status} /></td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={8} className="px-5 py-10 text-center text-on-surface-variant">No orders yet.</td></tr>
              )}
            </tbody>
          </table>
        </section>
      </main>
    </>
  );
}
