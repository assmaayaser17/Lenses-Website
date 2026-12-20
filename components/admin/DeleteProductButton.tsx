'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { deleteProduct } from '@/lib/actions/admin';
import { ConfirmDelete } from './ui';

export function DeleteProductButton({ id, name, shades }: { id: number; name: string; shades: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="px-4 py-2.5 border border-error text-error rounded-sm text-label-md uppercase tracking-wider hover:bg-error hover:text-on-error transition-colors"
      >
        Delete
      </button>
      <ConfirmDelete
        open={open}
        busy={busy}
        title={`Delete ${name}?`}
        message={`Warning: Deleting this product will remove it from your website and unlink its ${shades} assigned shade${shades === 1 ? '' : 's'}.`}
        onCancel={() => setOpen(false)}
        onConfirm={() =>
          start(async () => {
            const res = await deleteProduct(id);
            if (res.ok) router.push('/admin/products');
            else setOpen(false);
          })
        }
      />
    </>
  );
}
