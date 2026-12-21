import { getDb, type Db } from './db';
import { calcShipping, STOCK_STATUSES, ZONE_VALUES, type OrderStatus } from './config';
import { z } from 'zod';
import { isEgyptianMobile, normalizePhone } from './phone';

const itemsSchema = z
  .array(z.object({ variantId: z.number().int().positive(), qty: z.number().int().min(1).max(20) }))
  .min(1, 'Your bag is empty')
  .max(40);

/** What the website sends when a customer taps "Send Order on WhatsApp": the bag plus her delivery details. */
export const orderSchema = z.object({
  zone: z.enum(ZONE_VALUES, { message: 'Please choose your governorate / region' }),
  customerName: z.string().trim().min(2, 'Please enter your full name').max(80, 'Name is too long'),
  phone: z
    .string()
    .trim()
    .refine(isEgyptianMobile, 'Please enter a valid mobile number, e.g. 01012345678')
    .transform(normalizePhone),
  area: z.string().trim().min(2, 'Please enter your city / area').max(80, 'City / area is too long'),
  address: z.string().trim().min(5, 'Please enter your street, building, floor and apartment').max(300, 'Address is too long'),
  notes: z.string().trim().max(300, 'Notes are too long').default(''),
  items: itemsSchema,
});

export class OrderError extends Error {}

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

const VARIANT_SQL = `SELECT v.id, v.stock, v.available, s.name AS shade, s.image AS shade_image,
        p.id AS product_id, p.name, p.brand, p.price, p.status
   FROM variants v JOIN shades s ON s.id = v.shade_id JOIN products p ON p.id = v.product_id
   WHERE v.id = ?`;

const label = (v: { name: string; shade: string }) => (v.shade && v.shade !== v.name ? `${v.name} (${v.shade})` : v.name);
const holdsStock = (s: string) => STOCK_STATUSES.includes(s as OrderStatus);

function merge(items: { variantId: number; qty: number }[]) {
  const m = new Map<number, number>();
  for (const i of items) m.set(i.variantId, (m.get(i.variantId) ?? 0) + i.qty);
  return m;
}

async function nextNumber(tx: Db) {
  const n = ((await tx.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS n FROM orders').get<{ n: number }>()) as { n: number }).n;
  return `LS-${1000 + n}`;
}

type HeldItem = { variant_id: number; qty: number; name: string; shade: string };
const orderItems = (tx: Db, orderId: number) =>
  tx.prepare('SELECT variant_id, qty, name, shade FROM order_items WHERE order_id = ? AND variant_id IS NOT NULL').all<HeldItem>(orderId);

/** Takes an order's items out of stock; fails (and the transaction rolls back) if there isn't enough. */
async function takeStock(tx: Db, items: HeldItem[]) {
  for (const it of items) {
    const v = await tx.prepare('SELECT stock FROM variants WHERE id = ?').get<{ stock: number }>(it.variant_id);
    if (!v) continue; // shade was deleted since; nothing to take
    if (v.stock < it.qty) throw new OrderError(`Only ${v.stock} left of ${label(it)}. Update the stock or the order first.`);
    await tx
      .prepare('UPDATE variants SET stock = stock - ?, available = CASE WHEN stock - ? <= 0 THEN 0 ELSE available END WHERE id = ?')
      .run(it.qty, it.qty, it.variant_id);
  }
}

/** Puts an order's items back in stock (cancelled, back to pending, edited or deleted). */
async function returnStock(tx: Db, items: HeldItem[]) {
  for (const it of items)
    await tx.prepare('UPDATE variants SET available = CASE WHEN stock <= 0 THEN 1 ELSE available END, stock = stock + ? WHERE id = ?').run(it.qty, it.variant_id);
}

/** Website order: re-prices the bag from the database, checks availability and saves it as Pending.
 *  Stock is NOT taken yet — the owner confirms the order on WhatsApp first (see setOrderStatus). */
export async function createOrder(input: z.output<typeof orderSchema>) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const lines: { v: VariantRow; qty: number }[] = [];
    for (const [variantId, qty] of merge(input.items)) {
      const v = await tx.prepare(VARIANT_SQL).get<VariantRow>(variantId);
      if (!v || v.status !== 'Active' || !v.available || v.stock <= 0)
        throw new OrderError(`${v ? label(v) : 'An item'} is no longer available. Please remove it from your bag.`);
      if (v.stock < qty) throw new OrderError(`Only ${v.stock} left of ${label(v)}. Please reduce the quantity.`);
      lines.push({ v, qty });
    }

    const subtotal = lines.reduce((s, l) => s + l.v.price * l.qty, 0);
    const shipping = calcShipping(input.zone);
    const total = subtotal + shipping;
    const number = await nextNumber(tx);
    const res = await tx
      .prepare(
        `INSERT INTO orders (number, customer_name, phone, city, district, address, payment_method, status, subtotal, shipping, total)
         VALUES (?, ?, ?, ?, '', ?, 'whatsapp', 'Pending', ?, ?, ?)`,
      )
      .run(number, input.customerName, input.phone, input.zone, `${input.area} — ${input.address}`, subtotal, shipping, total);
    if (input.notes) await tx.prepare('UPDATE orders SET notes = ? WHERE id = ?').run(input.notes, res.lastInsertRowid);
    for (const { v, qty } of lines)
      await tx
        .prepare('INSERT INTO order_items (order_id, product_id, variant_id, name, brand, shade, price, qty, image) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(res.lastInsertRowid, v.product_id, v.id, v.name, v.brand, v.shade, v.price, qty, v.shade_image);

    return {
      number,
      zone: input.zone,
      customerName: input.customerName,
      phone: input.phone,
      area: input.area,
      address: input.address,
      notes: input.notes,
      subtotal,
      shipping,
      total,
      lines: lines.map(({ v, qty }) => ({ name: v.name, brand: v.brand, shade: v.shade, price: v.price, qty })),
    };
  });
}

/** Changes an order status. Confirmed / Shipped / Delivered hold stock; Pending and Cancelled don't. */
export async function setOrderStatus(orderId: number, status: OrderStatus) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const cur = await tx.prepare('SELECT status FROM orders WHERE id = ?').get<{ status: string }>(orderId);
    if (!cur || cur.status === status) return;
    const before = holdsStock(cur.status);
    const after = holdsStock(status);
    if (!before && after) await takeStock(tx, await orderItems(tx, orderId));
    if (before && !after) await returnStock(tx, await orderItems(tx, orderId));
    await tx.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, orderId);
  });
}

/** Order created or edited by the owner from the admin panel. Prices are hers to set (e.g. a discount agreed in the chat). */
export const adminOrderSchema = z.object({
  id: z.number().int().positive().optional(),
  zone: z.enum(ZONE_VALUES, { message: 'Choose the delivery region' }),
  customerName: z.string().trim().max(80),
  phone: z.string().trim().max(30),
  address: z.string().trim().max(300),
  notes: z.string().trim().max(1000),
  items: z
    .array(z.object({ variantId: z.number().int().positive(), qty: z.number().int().min(1).max(99), price: z.number().int().min(0).max(1_000_000) }))
    .min(1, 'Add at least one item'),
});

export async function saveAdminOrder(input: z.output<typeof adminOrderSchema>): Promise<number> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    let id = input.id;
    let status = 'Pending';
    if (id) {
      const cur = await tx.prepare('SELECT status FROM orders WHERE id = ?').get<{ status: string }>(id);
      if (!cur) throw new OrderError('This order no longer exists.');
      status = cur.status;
      if (holdsStock(status)) await returnStock(tx, await orderItems(tx, id));
      await tx.prepare('DELETE FROM order_items WHERE order_id = ?').run(id);
    } else {
      const res = await tx
        .prepare(
          `INSERT INTO orders (number, customer_name, phone, city, district, address, payment_method, status, subtotal, shipping, total)
           VALUES (?, '', '', ?, '', '', 'whatsapp', 'Pending', 0, 0, 0)`,
        )
        .run(await nextNumber(tx), input.zone);
      id = res.lastInsertRowid;
    }

    let subtotal = 0;
    const prices = new Map(input.items.map((i) => [i.variantId, i.price]));
    for (const [variantId, qty] of merge(input.items)) {
      const v = await tx.prepare(VARIANT_SQL).get<VariantRow>(variantId);
      if (!v) throw new OrderError('One of the items no longer exists. Remove it and try again.');
      const price = prices.get(variantId) ?? v.price;
      subtotal += price * qty;
      await tx
        .prepare('INSERT INTO order_items (order_id, product_id, variant_id, name, brand, shade, price, qty, image) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(id, v.product_id, v.id, v.name, v.brand, v.shade, price, qty, v.shade_image);
    }
    if (holdsStock(status)) await takeStock(tx, await orderItems(tx, id));

    const shipping = calcShipping(input.zone);
    await tx
      .prepare('UPDATE orders SET customer_name = ?, phone = ?, city = ?, address = ?, notes = ?, subtotal = ?, shipping = ?, total = ? WHERE id = ?')
      .run(input.customerName, input.phone, input.zone, input.address, input.notes, subtotal, shipping, subtotal + shipping, id);
    return id;
  });
}

/** Deletes an order, returning its stock if it was holding any. */
export async function deleteOrder(orderId: number) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const cur = await tx.prepare('SELECT status FROM orders WHERE id = ?').get<{ status: string }>(orderId);
    if (!cur) return;
    if (holdsStock(cur.status)) await returnStock(tx, await orderItems(tx, orderId));
    await tx.prepare('DELETE FROM order_items WHERE order_id = ?').run(orderId);
    await tx.prepare('DELETE FROM orders WHERE id = ?').run(orderId);
  });
}
