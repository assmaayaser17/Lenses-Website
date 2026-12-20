'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { updateOrderStatus } from '@/lib/actions/admin';
import { ORDER_STATUSES } from '@/lib/config';

export function OrderStatusSelect({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState('');
  return (
    <div className="flex flex-col gap-1.5">
      <select
        value={status}
        disabled={pending}
        onChange={(e) =>
          start(async () => {
            const res = await updateOrderStatus(id, e.target.value);
            setErr(res.ok ? '' : res.error);
            router.refresh();
          })
        }
        className="px-3.5 py-2 bg-surface border border-outline-variant rounded-sm text-body-md"
      >
        {ORDER_STATUSES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      {err && <p className="text-body-sm text-error">{err}</p>}
    </div>
  );
}
