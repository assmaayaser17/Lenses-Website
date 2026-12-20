'use client';

import { useEffect } from 'react';
import { Icon } from '@/components/ui/Icon';

export function Modal({
  open,
  onClose,
  children,
  width = 'max-w-md',
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-charcoal/50 flex items-center justify-center p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className={`bg-surface-container-lowest border border-outline-variant rounded-sm ${width} w-full p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto`}>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDelete({
  open,
  title,
  message,
  busy,
  onCancel,
  onConfirm,
  icon,
  children,
}: {
  open: boolean;
  title: string;
  message: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  icon?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Modal open={open} onClose={onCancel}>
      {icon ? (
        <div className="flex items-start gap-3">
          <Icon name="warning" className="text-headline-sm text-error shrink-0" />
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
            <p className="text-body-md text-on-surface-variant mt-1">{message}</p>
          </div>
        </div>
      ) : (
        <>
          <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
          <p className="text-body-md text-on-surface-variant">{message}</p>
        </>
      )}
      {children}
      <div className="flex justify-end gap-3 pt-3 border-t border-outline-variant">
        <button type="button" onClick={onCancel} className="px-4 py-2 border border-outline-variant rounded-sm text-label-md uppercase">Cancel</button>
        <button type="button" disabled={busy} onClick={onConfirm} className="px-4 py-2 bg-error text-on-error rounded-sm text-label-md uppercase disabled:opacity-60">
          {busy ? 'Deleting…' : 'Confirm Delete'}
        </button>
      </div>
    </Modal>
  );
}

export function Toast({ text, onClose, tone = 'ok' }: { text: string | null; onClose: () => void; tone?: 'ok' | 'error' }) {
  if (!text) return null;
  return (
    <div
      role="status"
      className={`rounded-sm px-4 py-3 flex items-center justify-between border ${
        tone === 'error' ? 'border-error bg-surface-container-lowest text-error' : 'bg-surface-container border-outline text-on-primary-container'
      }`}
    >
      <span className="text-body-md">{text}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss">
        <Icon name="close" />
      </button>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const cls =
    status === 'Active'
      ? 'bg-surface-container text-on-primary-container border border-outline'
      : status === 'Out of Stock'
        ? 'bg-error text-on-error'
        : 'bg-surface-container-low text-on-surface-variant border border-outline-variant';
  return <span className={`px-2.5 py-0.5 rounded-sm text-label-sm uppercase ${cls}`}>{status}</span>;
}

/** Uploads an image to the server and reports the public URL. */
export async function uploadImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Upload failed');
  return data.url as string;
}
