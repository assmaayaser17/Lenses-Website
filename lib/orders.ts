import { getDb } from './db';
import { calcShipping, CITIES, PAYMENT_METHODS, type OrderStatus } from './config';
import { z } from 'zod';

export const EG_PHONE = /^(?:\+?20|0)?1[0125]\d{8}$/;

export const orderSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(80),
  phone: z
    .string()
    .transform((s) => s.replace(/[\s\-()]/g, ''))
    .refine((s) => EG_PHONE.test(s), 'Please enter a valid Egyptian mobile number'),
  city: z.enum(CITIES.map((c) => c.value) as [string, ...string[]]),
  district: z.string().trim().min(2, 'Please enter your district / area').max(80),
  address: z.string().trim().min(5, 'Please enter your full street address').max(240),
  payment: z.enum(Object.keys(PAYMENT_METHODS) as [string, ...string[]]),
  items: z
    .array(z.object({ variantId: z.number().int().positive(), qty: z.number().int().min(1).max(20) }))
    .min(1, 'Your bag is empty')
    .max(40),
});

export class OrderError extends Error {}

export function normalizePhone(p: string): string {
  const d = p.replace(/\D/g, '');
  const local = d.startsWith('20') ? d.slice(2) : d.startsWith('0') ? d.slice(1) : d;
  return `+20${local}`;
}

type VariantRow = {
  id: number;
  stock: number;
  available: number;
  shade: string;
  shade_image: string;
  product_id: number;
  name: string;
  brand: string;
  price: number;
  status: string;
};

/** Re-prices the cart from the database, checks stock and creates the order atomically. */
export async function createOrder(input: z.output<typeof orderSchema>) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    // merge duplicate variants
    const wanted = new Map<number, number>();
    for (const i of input.items) wanted.set(i.variantId, (wanted.get(i.variantId) ?? 0) + i.qty);

    const lines: { v: VariantRow; qty: number }[] = [];
    for (const [variantId, qty] of wanted) {
      const v = await tx
        .prepare(
          `SELECT v.id, v.stock, v.available, s.name AS shade, s.image AS shade_image,
                  p.id AS product_id, p.name, p.brand, p.price, p.status
           FROM variants v JOIN shades s ON s.id = v.shade_id JOIN products p ON p.id = v.product_id
           WHERE v.id = ?`,
        )
        .get<VariantRow>(variantId);
      if (!v || v.status !== 'Active' || !v.available || v.stock <= 0)
        throw new OrderError(`${v?.name ?? 'An item'}${v ? ` (${v.shade})` : ''} is no longer available. Please remove it from your bag.`);
      if (v.stock < qty) throw new OrderError(`Only ${v.stock} left of ${v.name} (${v.shade}). Please reduce the quantity.`);
      lines.push({ v, qty });
    }

    const subtotal = lines.reduce((s, l) => s + l.v.price * l.qty, 0);
    const shipping = calcShipping(subtotal);
    const total = subtotal + shipping;

    const next = ((await tx.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS n FROM orders').get<{ n: number }>()) as { n: number }).n;
    const number = `LS-${1000 + next}`;
    const res = await tx
      .prepare(
        `INSERT INTO orders (number, customer_name, phone, city, district, address, payment_method, status, subtotal, shipping, total)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(number, input.name, normalizePhone(input.phone), input.city, input.district, input.address, input.payment, 'Pending', subtotal, shipping, total);
    const orderId = res.lastInsertRowid;

    for (const { v, qty } of lines) {
      await tx
        .prepare('INSERT INTO order_items (order_id, product_id, variant_id, name, brand, shade, price, qty, image) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(orderId, v.product_id, v.id, v.name, v.brand, v.shade, v.price, qty, v.shade_image);
      await tx
        .prepare('UPDATE variants SET stock = stock - ?, available = CASE WHEN stock - ? <= 0 THEN 0 ELSE available END WHERE id = ?')
        .run(qty, qty, v.id);
    }
    return { number, total, subtotal, shipping };
  });
}

/** Changes an order status; cancelling an order puts the stock back. */
export async function setOrderStatus(orderId: number, status: OrderStatus) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const cur = await tx.prepare('SELECT status FROM orders WHERE id = ?').get<{ status: string }>(orderId);
    if (!cur || cur.status === status) return;
    const items = () =>
      tx.prepare('SELECT variant_id, qty FROM order_items WHERE order_id = ? AND variant_id IS NOT NULL').all<{ variant_id: number; qty: number }>(orderId);
    if (status === 'Cancelled') {
      for (const it of await items())
        await tx.prepare('UPDATE variants SET available = CASE WHEN stock <= 0 THEN 1 ELSE available END, stock = stock + ? WHERE id = ?').run(it.qty, it.variant_id);
    } else if (cur.status === 'Cancelled') {
      for (const it of await items())
        await tx
          .prepare('UPDATE variants SET stock = MAX(0, stock - ?), available = CASE WHEN stock - ? <= 0 THEN 0 ELSE available END WHERE id = ?')
          .run(it.qty, it.qty, it.variant_id);
    }
    await tx.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, orderId);
  });
}
