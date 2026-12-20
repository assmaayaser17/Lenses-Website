'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { COLOR_FAMILIES, ORDER_STATUSES, PRODUCT_STATUSES } from '@/lib/config';
import { getDb, slugify } from '@/lib/db';
import { setOrderStatus } from '@/lib/orders';

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
const done = () => revalidatePath('/', 'layout');

function guard<A extends unknown[], R>(fn: (...args: A) => Promise<R> | R) {
  return async (...args: A): Promise<R | { ok: false; error: string }> => {
    await requireAdmin();
    try {
      return await fn(...args);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unexpected error';
      if (/UNIQUE constraint failed: products\.sku/.test(msg)) return fail('That product SKU is already in use.');
      if (/UNIQUE constraint failed: variants\.sku/.test(msg)) return fail('That variant SKU is already in use.');
      if (/UNIQUE constraint failed: shades\.name/.test(msg)) return fail('A shade with that name already exists.');
      if (/UNIQUE constraint failed: collections/.test(msg)) return fail('A collection with that name already exists.');
      if (/UNIQUE constraint failed: variants\.product_id, variants\.shade_id/.test(msg)) return fail('That shade is already assigned to this product.');
      console.error(e);
      return fail('Something went wrong. Please try again.');
    }
  };
}

const imageUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((s) => s === '' || /^\/(uploads|images)\/[\w.\-]+$/.test(s) || /^https:\/\//.test(s), 'Invalid image address');

const now = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
async function touch(productId: number, note: string) {
  const db = await getDb();
  await db.prepare('UPDATE products SET updated_at = ?, last_change = ? WHERE id = ?').run(now(), note, productId);
}

/* ================================================================ products */
const productSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2, 'Product name is required').max(100),
  sku: z.string().trim().min(2, 'Product SKU is required').max(40),
  brand: z.string().trim().max(60),
  shortDesc: z.string().trim().max(200),
  description: z.string().trim().max(2000),
  price: z.number().int('Price must be a whole number').min(1, 'Selling price is required').max(1_000_000),
  origPrice: z.number().int().min(0).max(1_000_000).nullable(),
  image: imageUrl,
  images: z.array(imageUrl).max(8),
  collectionId: z.number().int().positive().nullable(),
  color: z.union([z.enum(COLOR_FAMILIES), z.literal('')]), // '' = no color (makeup, accessories)
  status: z.enum(PRODUCT_STATUSES),
  bestSeller: z.boolean(),
  lensType: z.string().trim().max(80),
  material: z.string().trim().max(80),
  waterContent: z.string().trim().max(40),
  diameter: z.string().trim().max(40),
  baseCurve: z.string().trim().max(40),
  duration: z.string().trim().max(60),
  powers: z.string().trim().max(160),
  vision: z.string().trim().max(80).default(''),
  effect: z.string().trim().max(80).default(''),
});
export type ProductInput = z.input<typeof productSchema>;

export const saveProduct = guard(async (input: ProductInput): Promise<Result<{ id: number }>> => {
  const p = productSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const d = p.data;
  const orig = d.origPrice && d.origPrice > d.price ? d.origPrice : null;
  const db = await getDb();

  const id = await db.transaction(async (tx): Promise<number> => {
    let id = d.id;
    const cols = {
      sku: d.sku, name: d.name, brand: d.brand, short_desc: d.shortDesc, description: d.description, price: d.price, orig_price: orig,
      image: d.image, collection_id: d.collectionId, color: d.color, status: d.status, best_seller: d.bestSeller ? 1 : 0,
      lens_type: d.lensType, material: d.material, water_content: d.waterContent, diameter: d.diameter, base_curve: d.baseCurve,
      duration: d.duration, powers: d.powers, vision: d.vision, effect: d.effect,
    };
    if (id) {
      const prev = await tx.prepare('SELECT price, status FROM products WHERE id = ?').get<{ price: number; status: string }>(id);
      if (!prev) throw new Error('Product not found');
      const note = prev.price !== d.price ? `Updated price to ${d.price} EGP` : prev.status !== d.status ? `Status changed to ${d.status}` : 'Updated product details';
      await tx.prepare(
        `UPDATE products SET sku=@sku, name=@name, brand=@brand, short_desc=@short_desc, description=@description, price=@price, orig_price=@orig_price,
           image=@image, collection_id=@collection_id, color=@color, status=@status, best_seller=@best_seller, lens_type=@lens_type, material=@material,
           water_content=@water_content, diameter=@diameter, base_curve=@base_curve, duration=@duration, powers=@powers, vision=@vision, effect=@effect, updated_at=@now, last_change=@note
         WHERE id=@id`,
      ).run({ ...cols, id, now: now(), note });
    } else {
      let slug = slugify(d.name) || 'product';
      for (let n = 2; await tx.prepare('SELECT 1 FROM products WHERE slug = ?').get(slug); n++) slug = `${slugify(d.name)}-${n}`;
      const maxSort = ((await tx.prepare('SELECT COALESCE(MAX(sort), 0) m FROM products').get<{ m: number }>()) as { m: number }).m;
      id = (
        await tx
          .prepare(
            `INSERT INTO products (slug, sku, name, brand, short_desc, description, price, orig_price, image, collection_id, color, status, best_seller,
               lens_type, material, water_content, diameter, base_curve, duration, powers, vision, effect, sort, last_change, created_at, updated_at)
             VALUES (@slug,@sku,@name,@brand,@short_desc,@description,@price,@orig_price,@image,@collection_id,@color,@status,@best_seller,
               @lens_type,@material,@water_content,@diameter,@base_curve,@duration,@powers,@vision,@effect,@sort,'Product created',@now,@now)`,
          )
          .run({ ...cols, slug, sort: maxSort + 1, now: now() })
      ).lastInsertRowid;
    }
    await tx.prepare('DELETE FROM product_images WHERE product_id = ?').run(id);
    const urls = d.images.filter(Boolean);
    for (let i = 0; i < urls.length; i++) await tx.prepare('INSERT INTO product_images (product_id, url, sort) VALUES (?,?,?)').run(id, urls[i], i);
    return id;
  });
  done();
  return { ok: true, id };
});

export const deleteProduct = guard(async (id: number): Promise<Result> => {
  const db = await getDb();
  await db.transaction(async (tx) => {
    // explicit instead of relying on ON DELETE CASCADE (foreign keys may be off on the hosted database)
    await tx.prepare('DELETE FROM variants WHERE product_id = ?').run(id);
    await tx.prepare('DELETE FROM product_images WHERE product_id = ?').run(id);
    await tx.prepare('DELETE FROM products WHERE id = ?').run(id);
  });
  done();
  return { ok: true };
});

/* ================================================================= variants */
export const assignVariant = guard(async (input: { productId: number; shadeId: number; sku: string; stock: number }): Promise<Result> => {
  const p = z
    .object({ productId: z.number().int(), shadeId: z.number().int(), sku: z.string().trim().min(2, 'Variant SKU is required').max(50), stock: z.number().int().min(0).max(100000) })
    .safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const db = await getDb();
  await db.prepare('INSERT INTO variants (product_id, shade_id, sku, stock, available) VALUES (?,?,?,?,?)').run(p.data.productId, p.data.shadeId, p.data.sku, p.data.stock, p.data.stock > 0 ? 1 : 0);
  const shade = (await db.prepare('SELECT name FROM shades WHERE id = ?').get<{ name: string }>(p.data.shadeId)) as { name: string };
  await touch(p.data.productId, `Assigned shade ${shade.name}`);
  done();
  return { ok: true };
});

export const updateVariant = guard(async (input: { id: number; sku?: string; stock?: number }): Promise<Result> => {
  const db = await getDb();
  const v = await db.prepare('SELECT product_id, sku, stock FROM variants WHERE id = ?').get<{ product_id: number; sku: string; stock: number }>(input.id);
  if (!v) return fail('Variant not found');
  if (input.sku !== undefined) {
    const sku = input.sku.trim();
    if (sku.length < 2) return fail('Variant SKU is required');
    await db.prepare('UPDATE variants SET sku = ? WHERE id = ?').run(sku, input.id);
  }
  if (input.stock !== undefined) {
    if (!Number.isInteger(input.stock) || input.stock < 0 || input.stock > 100000) return fail('Stock must be a whole number ≥ 0');
    await db.prepare('UPDATE variants SET stock = ?, available = CASE WHEN ? <= 0 THEN 0 ELSE available END WHERE id = ?').run(input.stock, input.stock, input.id);
    await touch(v.product_id, 'Updated stock');
  }
  done();
  return { ok: true };
});

export const toggleVariant = guard(async (id: number): Promise<Result> => {
  const db = await getDb();
  const v = await db
    .prepare('SELECT v.product_id, v.stock, v.available, s.name FROM variants v JOIN shades s ON s.id = v.shade_id WHERE v.id = ?')
    .get<{ product_id: number; stock: number; available: number; name: string }>(id);
  if (!v) return fail('Variant not found');
  const sellable = v.available === 1 && v.stock > 0;
  if (sellable) {
    await db.prepare('UPDATE variants SET available = 0 WHERE id = ?').run(id);
    await touch(v.product_id, `${v.name} marked Out of Stock`);
  } else {
    if (v.stock <= 0) return fail('Set a stock quantity above 0 before marking this shade as available.');
    await db.prepare('UPDATE variants SET available = 1 WHERE id = ?').run(id);
    await touch(v.product_id, `${v.name} marked Available`);
  }
  done();
  return { ok: true };
});

export const removeVariant = guard(async (id: number): Promise<Result> => {
  const db = await getDb();
  const v = await db.prepare('SELECT v.product_id, s.name FROM variants v JOIN shades s ON s.id = v.shade_id WHERE v.id = ?').get<{ product_id: number; name: string }>(id);
  if (!v) return fail('Variant not found');
  await db.prepare('DELETE FROM variants WHERE id = ?').run(id);
  await touch(v.product_id, `Removed shade ${v.name}`);
  done();
  return { ok: true };
});

/* =============================================================== collections */
const collectionSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2, 'Collection name is required').max(60),
  description: z.string().trim().max(240),
  image: imageUrl,
  productIds: z.array(z.number().int()).max(500),
});

export const saveCollection = guard(async (input: z.input<typeof collectionSchema>): Promise<Result> => {
  const p = collectionSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const d = p.data;
  const db = await getDb();
  await db.transaction(async (tx) => {
    let id = d.id;
    if (id) {
      await tx.prepare('UPDATE collections SET name = ?, description = ?, image = COALESCE(NULLIF(?, \'\'), image) WHERE id = ?').run(d.name, d.description, d.image, id);
    } else {
      let slug = slugify(d.name.replace(/\s+collection$/i, '')) || 'collection';
      for (let n = 2; await tx.prepare('SELECT 1 FROM collections WHERE slug = ?').get(slug); n++) slug = `${slugify(d.name)}-${n}`;
      const first = d.productIds.length ? (await tx.prepare('SELECT image FROM products WHERE id = ?').get<{ image: string }>(d.productIds[0]))?.image : '';
      id = (await tx.prepare('INSERT INTO collections (slug, name, description, image, active) VALUES (?,?,?,?,1)').run(slug, d.name, d.description, d.image || first || '')).lastInsertRowid;
    }
    await tx.prepare('UPDATE products SET collection_id = NULL WHERE collection_id = ?').run(id);
    for (const pid of d.productIds) await tx.prepare('UPDATE products SET collection_id = ? WHERE id = ?').run(id, pid);
  });
  done();
  return { ok: true };
});

export const toggleCollection = guard(async (id: number): Promise<Result> => {
  await (await getDb()).prepare('UPDATE collections SET active = 1 - active WHERE id = ?').run(id);
  done();
  return { ok: true };
});

export const deleteCollection = guard(async (id: number, reassignTo: number | null): Promise<Result> => {
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx.prepare('UPDATE products SET collection_id = ? WHERE collection_id = ?').run(reassignTo && reassignTo !== id ? reassignTo : null, id);
    await tx.prepare('DELETE FROM collections WHERE id = ?').run(id);
  });
  done();
  return { ok: true };
});

/* ================================================================== shades */
const shadeSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2, 'Shade name is required').max(50),
  description: z.string().trim().max(200),
  image: imageUrl,
});

export const saveShade = guard(async (input: z.input<typeof shadeSchema>): Promise<Result> => {
  const p = shadeSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const d = p.data;
  const db = await getDb();
  if (d.id) await db.prepare("UPDATE shades SET name = ?, description = ?, image = COALESCE(NULLIF(?, ''), image) WHERE id = ?").run(d.name, d.description, d.image, d.id);
  else {
    if (!d.image) return fail('Please upload an eye close-up image for this shade.');
    await db.prepare('INSERT INTO shades (name, description, image, active) VALUES (?,?,?,1)').run(d.name, d.description, d.image);
  }
  done();
  return { ok: true };
});

export const deleteShade = guard(async (id: number): Promise<Result> => {
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx.prepare('DELETE FROM variants WHERE shade_id = ?').run(id);
    await tx.prepare('DELETE FROM shades WHERE id = ?').run(id);
  });
  done();
  return { ok: true };
});

/* ================================================================== orders */
export const updateOrderStatus = guard(async (id: number, status: string): Promise<Result> => {
  const s = z.enum(ORDER_STATUSES).safeParse(status);
  if (!s.success) return fail('Invalid status');
  await setOrderStatus(id, s.data);
  done();
  return { ok: true };
});
