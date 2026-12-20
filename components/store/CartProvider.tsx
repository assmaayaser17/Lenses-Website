'use client';

import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { calcShipping } from '@/lib/config';

export type CartItem = {
  variantId: number;
  productId: number;
  slug: string;
  name: string;
  brand: string;
  shade: string;
  price: number;
  qty: number;
  img: string;
  /** filled in by the server sync */
  stock?: number;
  unavailable?: boolean;
};

type CartCtx = {
  ready: boolean;
  items: CartItem[];
  count: number;
  subtotal: number;
  shipping: number;
  total: number;
  addItem: (item: Omit<CartItem, 'qty'>, qty?: number, opts?: { silent?: boolean }) => void;
  setQty: (variantId: number, qty: number) => void;
  removeItem: (variantId: number) => void;
  clear: () => void;
  toast: (text: string) => void;
};

const KEY = 'shama_cart_v2';
const Ctx = createContext<CartCtx | null>(null);

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart must be used inside <CartProvider>');
  return c;
}

function read(): CartItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // load + keep tabs in sync
  useEffect(() => {
    setItems(read());
    setReady(true);
    const onStorage = (e: StorageEvent) => e.key === KEY && setItems(read());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persist = useCallback((next: CartItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }, []);

  // Refresh prices / availability from the server once the cart has loaded
  const synced = useRef(false);
  useEffect(() => {
    if (!ready || synced.current || items.length === 0) return;
    synced.current = true;
    fetch('/api/cart/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: items.map((i) => i.variantId) }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { items: Record<string, Omit<CartItem, 'qty'> & { stock: number; unavailable: boolean }> } | null) => {
        if (!data) return;
        const cur = read();
        const next = cur
          .filter((i) => data.items[i.variantId])
          .map((i) => {
            const s = data.items[i.variantId];
            return { ...i, ...s, qty: i.qty };
          });
        persist(next);
      })
      .catch(() => {});
  }, [ready, items, persist]);

  const toast = useCallback((text: string) => {
    setToastText(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastText(null), 2800);
  }, []);

  const addItem: CartCtx['addItem'] = useCallback(
    (item, qty = 1, opts) => {
      const cur = read();
      const existing = cur.find((i) => i.variantId === item.variantId);
      const next = existing
        ? cur.map((i) => (i.variantId === item.variantId ? { ...i, ...item, qty: i.qty + qty } : i))
        : [...cur, { ...item, qty }];
      persist(next);
      if (!opts?.silent) toast(`${item.name} added to bag`);
    },
    [persist, toast],
  );

  const setQty = useCallback((variantId: number, qty: number) => persist(read().map((i) => (i.variantId === variantId ? { ...i, qty: Math.max(1, qty) } : i))), [persist]);
  const removeItem = useCallback((variantId: number) => persist(read().filter((i) => i.variantId !== variantId)), [persist]);
  const clear = useCallback(() => persist([]), [persist]);

  const value = useMemo<CartCtx>(() => {
    const payable = items.filter((i) => !i.unavailable);
    const subtotal = payable.reduce((s, i) => s + i.price * i.qty, 0);
    const shipping = items.length ? calcShipping(subtotal) : 0;
    return {
      ready,
      items,
      count: items.reduce((s, i) => s + i.qty, 0),
      subtotal,
      shipping,
      total: subtotal + shipping,
      addItem,
      setQty,
      removeItem,
      clear,
      toast,
    };
  }, [items, ready, addItem, setQty, removeItem, clear, toast]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {toastText && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 bg-charcoal text-soft-white px-5 py-3.5 rounded-sm border border-outline flex items-center gap-3"
        >
          <Icon name="check_circle" className="text-dusty-rose text-title-md" />
          <span className="text-body-md">{toastText}</span>
          <Link href="/cart" className="text-label-md uppercase tracking-wider text-blush-pink underline ml-2">
            View Bag
          </Link>
        </div>
      )}
    </Ctx.Provider>
  );
}
