'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Icon } from '@/components/ui/Icon';
import { updateOrderStatus } from '@/lib/actions/admin';
import { STOCK_STATUSES, type OrderStatus } from '@/lib/config';
import { Modal } from './ui';

/** One-tap buttons: move an order to its next step (Pending → Confirmed → Shipped → Delivered), or cancel it. */
const NEXT: Record<string, { to: string; label: string; icon: string; primary?: boolean }> = {
  Pending: { to: 'Confirmed', label: 'Customer Bought', icon: 'check_circle', primary: true },
  Confirmed: { to: 'Shipped', label: 'Mark Shipped', icon: 'local_shipping' },
  Shipped: { to: 'Delivered', label: 'Mark Delivered', icon: 'inventory' },
};
const CANCELLABLE = ['Pending', 'Confirmed', 'Shipped'];

export function OrderNextStep({ id, number, status, full = false }: { id: number; number?: string; status: string; full?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState('');
  const [asking, setAsking] = useState(false);
  const next = NEXT[status];

  const go = (to: string) =>
    start(async () => {
      const res = await updateOrderStatus(id, to);
      setErr(res.ok ? '' : res.error);
      setAsking(false);
      router.refresh();
    });

  if (status === 'Cancelled')
    return (
      <span className={`inline-flex items-center gap-1.5 text-label-md uppercase tracking-wider text-error ${full ? 'py-1' : ''}`}>
        <Icon name="cancel" className="text-body-lg" />
        Cancelled
      </span>
    );
  if (!next && !CANCELLABLE.includes(status)) return null;

  const size = full ? 'w-full px-4 py-2.5' : 'px-3 py-1.5';
  return (
    <div className={`flex flex-col gap-1 ${full ? 'w-full' : ''}`}>
      <div className={`flex gap-2 ${full ? 'flex-col' : 'items-center'}`}>
        {next && (
          <button
            type="button"
            disabled={pending}
            onClick={() => go(next.to)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-sm border text-label-md uppercase tracking-wider whitespace-nowrap transition-colors disabled:opacity-60 ${size} ${
              next.primary
                ? 'bg-[#1f9d55] border-[#1f9d55] text-white hover:brightness-95'
                : 'bg-surface-container-lowest border-outline text-on-surface hover:border-primary hover:text-primary'
            }`}
          >
            <Icon name={next.icon} className="text-body-lg" />
            {pending ? 'Saving…' : next.label}
          </button>
        )}
        {CANCELLABLE.includes(status) && (
          <button
            type="button"
            disabled={pending}
            onClick={() => setAsking(true)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-sm border border-error text-error bg-surface-container-lowest text-label-md uppercase tracking-wider whitespace-nowrap hover:bg-error hover:text-on-error transition-colors disabled:opacity-60 ${size}`}
          >
            <Icon name="close" className="text-body-lg" />
            Cancel
          </button>
        )}
      </div>
      {err && <p className="text-body-sm text-error max-w-[260px]">{err}</p>}

      <Modal open={asking} onClose={() => setAsking(false)}>
        <div className="flex items-start gap-3">
          <Icon name="warning" className="text-headline-sm text-error shrink-0" />
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">Cancel order{number ? ` ${number}` : ''}?</h2>
            <p className="text-body-md text-on-surface-variant mt-1">
              Use this when the customer cancels.{' '}
              {STOCK_STATUSES.includes(status as OrderStatus) ? 'Its items go back into stock.' : 'Stock is not affected — it was never taken.'} The order stays in your list as Cancelled.
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-3 border-t border-outline-variant">
          <button type="button" onClick={() => setAsking(false)} className="px-4 py-2 border border-outline-variant rounded-sm text-label-md uppercase">
            Keep Order
          </button>
          <button type="button" disabled={pending} onClick={() => go('Cancelled')} className="px-4 py-2 bg-error text-on-error rounded-sm text-label-md uppercase disabled:opacity-60">
            {pending ? 'Cancelling…' : 'Cancel Order'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
