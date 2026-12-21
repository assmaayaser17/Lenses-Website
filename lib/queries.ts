import { getDb, slugify } from './db';
import { ACCESSORIES, isLensBrand, MAKEUP, type ColorFamily, type OrderStatus, type ProductStatus } from './config';

export const SELLABLE = 'v.available = 1 AND v.stock > 0';

/* ------------------------------------------------------------------ types */
export type ProductCard = {
  id: number;
  slug: string;
  sku: string;
  name: string;
  brand: string;
  color: ColorFamily | string;
  price: number;
  origPrice: number | null;
  image: string;
  bestSeller: boolean;
  status: ProductStatus;
  collectionId: number | null;
  collectionSlug: string | null;
  collectionName: string | null;
  totalShades: number;
  sellableShades: number;
  firstVariantId: number | null;
  firstShade: string | null;
  firstShadeImage: string | null;
  createdAt: string;
  updatedAt: string;
  lastChange: string;
  sort: number;
  duration: string;
};

export type Collection = {
  id: number;
  slug: string;
  name: string;
  description: string;
  image: string;
  active: boolean;
  productCount: number;
};

export type Shade = {
  id: number;
  name: string;
  description: string;
  image: string;
  active: boolean;
  products: string[];
  productIds: number[];
  brands: string[];
};

export type Variant = {
  id: number;
  productId: number;
  shadeId: number;
  shadeName: string;
  shadeDescription: string;
  image: string;
  sku: string;
  stock: number;
  available: boolean;
};

export type ProductDetail = ProductCard & {
  shortDesc: string;
  description: string;
  lensType: string;
  material: string;
  waterContent: string;
  diameter: string;
  baseCurve: string;
  duration: string;
  powers: string;
  vision: string;
  effect: string;
  images: { id: number; url: string }[];
  variants: Variant[];
};

export type OrderRow = {
  id: number;
  number: string;
  customerName: string;
  phone: string;
  city: string;
  district: string;
  address: string;
  paymentMethod: string;
  status: OrderStatus;
  subtotal: number;
  shipping: number;
  total: number;
  notes: string;
  createdAt: string;
  itemCount: number;
};
export type OrderItemRow = {
  id: number;
  variant_id: number | null;
  name: string;
  brand: string;
  shade: string;
  price: number;
  qty: number;
  image: string;
};

/* ---------------------------------------------------------------- mappers */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

const PRODUCT_SELECT = `
  SELECT p.*, c.slug AS c_slug, c.name AS c_name,
    (SELECT COUNT(*) FROM variants v WHERE v.product_id = p.id) AS total_shades,
    (SELECT COUNT(*) FROM variants v WHERE v.product_id = p.id AND ${SELLABLE}) AS sellable_shades,
    (SELECT v.id FROM variants v WHERE v.product_id = p.id AND ${SELLABLE} ORDER BY v.id LIMIT 1) AS first_variant,
    (SELECT s.name FROM variants v JOIN shades s ON s.id = v.shade_id WHERE v.product_id = p.id AND ${SELLABLE} ORDER BY v.id LIMIT 1) AS first_shade,
    (SELECT s.image FROM variants v JOIN shades s ON s.id = v.shade_id WHERE v.product_id = p.id AND ${SELLABLE} ORDER BY v.id LIMIT 1) AS first_shade_image
  FROM products p LEFT JOIN collections c ON c.id = p.collection_id
`;

function mapCard(r: Row): ProductCard {
  return {
    id: r.id,
    slug: r.slug,
    sku: r.sku,
    name: r.name,
    brand: r.brand,
    color: r.color,
    price: r.price,
    origPrice: r.orig_price ?? null,
    image: r.image,
    bestSeller: !!r.best_seller,
    status: r.status,
    collectionId: r.collection_id ?? null,
    collectionSlug: r.c_slug ?? null,
    collectionName: r.c_name ?? null,
    totalShades: r.total_shades,
    sellableShades: r.sellable_shades,
    firstVariantId: r.first_variant ?? null,
    firstShade: r.first_shade ?? null,
    firstShadeImage: r.first_shade_image ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    lastChange: r.last_change,
    sort: r.sort,
    duration: r.duration ?? '',
  };
}

export { isPurchasable } from './product-utils';

/* ------------------------------------------------------------- storefront */
export async function listStoreProducts(): Promise<ProductCard[]> {
  const db = await getDb();
  const rows = await db.prepare(`${PRODUCT_SELECT} WHERE p.status != 'Draft' ORDER BY p.sort, p.id`).all();
  return rows.map(mapCard);
}

export async function listBestSellers(limit = 4): Promise<ProductCard[]> {
  const db = await getDb();
  const rows = await db.prepare(`${PRODUCT_SELECT} WHERE p.status != 'Draft' AND p.best_seller = 1 ORDER BY p.id LIMIT ?`).all(limit);
  return rows.map(mapCard);
}

export async function getStoreProductBySlug(slug: string): Promise<ProductDetail | null> {
  const db = await getDb();
  const r = await db.prepare(`${PRODUCT_SELECT} WHERE p.slug = ? AND p.status != 'Draft'`).get(slug);
  return r ? withDetail(r) : null;
}

export async function getProductById(id: number): Promise<ProductDetail | null> {
  const db = await getDb();
  const r = await db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(id);
  return r ? withDetail(r) : null;
}

async function withDetail(r: Row): Promise<ProductDetail> {
  const db = await getDb();
  const [images, variants] = await Promise.all([
    db.prepare('SELECT id, url FROM product_images WHERE product_id = ? ORDER BY sort, id').all<{ id: number; url: string }>(r.id),
    listVariants(r.id),
  ]);
  return {
    ...mapCard(r),
    shortDesc: r.short_desc,
    description: r.description,
    lensType: r.lens_type,
    material: r.material,
    waterContent: r.water_content,
    diameter: r.diameter,
    baseCurve: r.base_curve,
    duration: r.duration,
    powers: r.powers,
    vision: r.vision ?? '',
    effect: r.effect ?? '',
    images,
    variants,
  };
}

export async function listRelated(p: { id: number; collectionId: number | null; brand: string }, limit = 4): Promise<ProductCard[]> {
  const all = (await listStoreProducts()).filter((x) => x.id !== p.id);
  // Makeup / accessories: show the rest of their own section first.
  const same = all.filter((x) => (p.collectionId && x.collectionId === p.collectionId) || (!isLensBrand(p.brand) && x.brand === p.brand));
  const rest = all.filter((x) => !same.includes(x)).sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller));
  return [...same, ...rest].slice(0, limit);
}

export async function listActiveCollections(): Promise<Collection[]> {
  return (await listCollections()).filter((c) => c.active);
}

/* ------------------------------------------------------------ collections */
export async function listCollections(): Promise<Collection[]> {
  const db = await getDb();
  const rows = await db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.collection_id = c.id) AS product_count
       FROM collections c ORDER BY c.id`,
    )
    .all();
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    image: r.image,
    active: !!r.active,
    productCount: r.product_count,
  }));
}

export async function getCollectionProductIds(collectionId: number): Promise<number[]> {
  const db = await getDb();
  return (await db.prepare('SELECT id FROM products WHERE collection_id = ?').all(collectionId)).map((r) => r.id);
}

/* ----------------------------------------------------------------- shades */
export async function listShades(): Promise<Shade[]> {
  const db = await getDb();
  const [rows, assigned] = await Promise.all([
    db.prepare('SELECT * FROM shades ORDER BY id').all(),
    db
      .prepare(`SELECT v.shade_id, p.id AS product_id, p.name, p.brand, (v.available = 1 AND v.stock > 0) AS sellable FROM variants v JOIN products p ON p.id = v.product_id ORDER BY p.id`)
      .all(),
  ]);
  const nonLensOnly = (id: number) => {
    const bs = assigned.filter((a) => a.shade_id === id).map((a) => a.brand as string);
    return bs.length > 0 && bs.every((b) => !isLensBrand(b));
  };
  return rows.filter((r) => !nonLensOnly(r.id)).map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    image: r.image,
    // A shade counts as "inactive" when it is assigned to products but none of those variants can be sold.
    active: !assigned.some((a) => a.shade_id === r.id) || assigned.some((a) => a.shade_id === r.id && a.sellable),
    products: assigned.filter((a) => a.shade_id === r.id).map((a) => a.name),
    productIds: assigned.filter((a) => a.shade_id === r.id).map((a) => a.product_id),
    brands: [...new Set(assigned.filter((a) => a.shade_id === r.id).map((a) => a.brand as string))],
  }));
}

export async function listVariants(productId: number): Promise<Variant[]> {
  const db = await getDb();
  const rows = await db
    .prepare(
      `SELECT v.*, s.name AS shade_name, s.description AS shade_desc, s.image AS shade_image
       FROM variants v JOIN shades s ON s.id = v.shade_id
       WHERE v.product_id = ? ORDER BY v.id`,
    )
    .all(productId);
  return rows.map((r) => ({
    id: r.id,
    productId: r.product_id,
    shadeId: r.shade_id,
    shadeName: r.shade_name,
    shadeDescription: r.shade_desc,
    image: r.shade_image,
    sku: r.sku,
    stock: r.stock,
    available: !!r.available && r.stock > 0,
  }));
}

/* ------------------------------------------------------------------ admin */
export async function listAdminProducts(): Promise<ProductCard[]> {
  const db = await getDb();
  return (await db.prepare(`${PRODUCT_SELECT} ORDER BY p.id`).all()).map(mapCard);
}

export async function getAdminStats() {
  const db = await getDb();
  const n = async (sql: string) => ((await db.prepare(sql).get<{ n: number }>()) as { n: number }).n;
  const [products, activeProducts, collections, names, shades, outOfStockVariants, pendingOrders, orders] = await Promise.all([
    n('SELECT COUNT(*) n FROM products'),
    n("SELECT COUNT(*) n FROM products WHERE status = 'Active'"),
    n('SELECT COUNT(*) n FROM collections'),
    db.prepare('SELECT name FROM collections ORDER BY id').all(),
    n('SELECT COUNT(*) n FROM shades'),
    n('SELECT COUNT(*) n FROM variants v WHERE NOT (v.available = 1 AND v.stock > 0)'),
    n("SELECT COUNT(*) n FROM orders WHERE status = 'Pending'"),
    n('SELECT COUNT(*) n FROM orders'),
  ]);
  return {
    products,
    activeProducts,
    collections,
    collectionNames: names.map((r) => String(r.name).replace(/ Collection$/, '')),
    shades,
    outOfStockVariants,
    pendingOrders,
    orders,
  };
}

export async function listRecentlyAdded(limit = 3): Promise<ProductCard[]> {
  const db = await getDb();
  return (await db.prepare(`${PRODUCT_SELECT} ORDER BY p.created_at DESC, p.id DESC LIMIT ?`).all(limit)).map(mapCard);
}

export async function listRecentlyUpdated(limit = 3): Promise<(ProductCard & { variantsOut: number })[]> {
  const db = await getDb();
  const rows = await db.prepare(`SELECT * FROM (${PRODUCT_SELECT} ORDER BY p.updated_at DESC, p.id DESC LIMIT ?)`).all(limit);
  return Promise.all(
    rows.map(async (r) => ({
      ...mapCard(r),
      variantsOut: ((await db
        .prepare('SELECT COUNT(*) n FROM variants v WHERE v.product_id = ? AND NOT (v.available = 1 AND v.stock > 0)')
        .get<{ n: number }>(r.id)) as { n: number }).n,
    })),
  );
}

export async function listBrands(): Promise<string[]> {
  const db = await getDb();
  const brands = (await db.prepare("SELECT DISTINCT brand FROM products WHERE brand != '' AND status != 'Draft' ORDER BY brand").all()).map(
    (r) => r.brand as string,
  );
  // Lens brands first, then Makeup, then Accessories.
  return [...brands.filter(isLensBrand), ...[MAKEUP, ACCESSORIES].filter((b) => brands.includes(b))];
}

/* ----------------------------------------------------------------- brands */
export type BrandSummary = { name: string; slug: string; image: string; lensCount: number; colorCount: number; minPrice: number };

/* ------------------------------------------------- makeup & lens cases */
export type ExtraItem = {
  id: number;
  slug: string;
  category: 'Makeup' | 'Accessories';
  name: string;
  variantLabel: string;
  description: string;
  price: number;
  origPrice: number | null;
  image: string;
  images: string[];
  status: ProductStatus;
  stock: number;
  available: boolean;
};

/** Makeup and lens-case items for their own admin page (each is a product with one stock line). */
export async function listExtras(): Promise<ExtraItem[]> {
  const db = await getDb();
  const rows = await db
    .prepare(
      `SELECT p.*, s.name AS shade, v.stock, v.available
       FROM products p LEFT JOIN variants v ON v.id = (SELECT id FROM variants WHERE product_id = p.id ORDER BY id LIMIT 1)
       LEFT JOIN shades s ON s.id = v.shade_id
       WHERE p.brand IN (?, ?) ORDER BY p.brand DESC, p.id DESC`,
    )
    .all(MAKEUP, ACCESSORIES);
  const imgs = await db.prepare('SELECT product_id, url FROM product_images ORDER BY sort, id').all<{ product_id: number; url: string }>();
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    category: r.brand,
    name: r.name,
    variantLabel: r.shade && r.shade !== r.name ? r.shade : '',
    description: r.description,
    price: r.price,
    origPrice: r.orig_price ?? null,
    image: r.image,
    images: imgs.filter((i) => i.product_id === r.id).map((i) => i.url),
    status: r.status,
    stock: r.stock ?? 0,
    available: !!r.available && (r.stock ?? 0) > 0,
  }));
}

/** Each lens brand with the price and color family of its latest color, used to pre-fill a new shade. */
export async function listBrandDefaults(): Promise<{ brand: string; price: number | null; color: string }[]> {
  const db = await getDb();
  return db
    .prepare(
      `SELECT b.name AS brand,
              (SELECT price FROM products p WHERE p.brand = b.name ORDER BY (status = 'Draft'), id DESC LIMIT 1) AS price,
              COALESCE((SELECT color FROM products p WHERE p.brand = b.name ORDER BY (status = 'Draft'), id DESC LIMIT 1), '') AS color
       FROM brands b ORDER BY b.name`,
    )
    .all<{ brand: string; price: number | null; color: string }>();
}

export type AdminBrand = { id: number; name: string; slug: string; description: string; image: string; cover: string; productCount: number; activeCount: number; minPrice: number | null };

/** Lens brands for the admin Brands page, with how many colors each has. */
export async function listAdminBrands(): Promise<AdminBrand[]> {
  const db = await getDb();
  const rows = await db
    .prepare(
      `SELECT b.*,
              (SELECT COUNT(*) FROM products p WHERE p.brand = b.name) AS product_count,
              (SELECT COUNT(*) FROM products p WHERE p.brand = b.name AND p.status = 'Active') AS active_count,
              (SELECT MIN(price) FROM products p WHERE p.brand = b.name AND p.status != 'Draft') AS min_price,
              (SELECT image FROM products p WHERE p.brand = b.name AND p.image != '' ORDER BY (status = 'Draft'), id DESC LIMIT 1) AS product_image
       FROM brands b ORDER BY b.name`,
    )
    .all();
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: slugify(r.name),
    description: r.description,
    image: r.image,
    cover: r.image || r.product_image || '',
    productCount: r.product_count,
    activeCount: r.active_count,
    minPrice: r.min_price ?? null,
  }));
}

/** Brand names for the product form's brand picker. */
export async function listBrandNames(): Promise<string[]> {
  const db = await getDb();
  return (await db.prepare('SELECT name FROM brands ORDER BY name').all<{ name: string }>()).map((r) => r.name);
}

async function brandInfo(): Promise<Map<string, { image: string; description: string }>> {
  const db = await getDb();
  const rows = await db.prepare('SELECT name, image, description FROM brands').all<{ name: string; image: string; description: string }>();
  return new Map(rows.map((r) => [r.name, r]));
}

export async function listBrandSummaries(): Promise<BrandSummary[]> {
  const info = await brandInfo();
  const byBrand = new Map<string, ProductCard[]>();
  for (const p of await listStoreProducts()) {
    if (!p.brand || !isLensBrand(p.brand)) continue;
    byBrand.set(p.brand, [...(byBrand.get(p.brand) ?? []), p]);
  }
  return [...byBrand.entries()]
    .map(([name, ps]) => ({
      name,
      slug: slugify(name),
      image: info.get(name)?.image || ps[0].image,
      lensCount: ps.length,
      colorCount: ps.reduce((n, p) => n + p.totalShades, 0),
      minPrice: Math.min(...ps.map((p) => p.price)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Every lens of a brand with all of its colors (variants), for the brand page. */
export async function getBrandCatalog(slug: string): Promise<{ name: string; slug: string; description: string; products: ProductDetail[] } | null> {
  const list = (await listStoreProducts()).filter((p) => p.brand && slugify(p.brand) === slug);
  if (!list.length) return null;
  const products = (await Promise.all(list.map((p) => getProductById(p.id)))).filter((p): p is ProductDetail => !!p);
  return { name: list[0].brand, slug, description: (await brandInfo()).get(list[0].brand)?.description ?? '', products };
}

/* ----------------------------------------------------------------- orders */
export async function listOrders(): Promise<OrderRow[]> {
  const db = await getDb();
  const rows = await db
    .prepare(
      `SELECT o.*, (SELECT COALESCE(SUM(qty),0) FROM order_items i WHERE i.order_id = o.id) AS item_count
       FROM orders o ORDER BY o.id DESC`,
    )
    .all();
  return rows.map(mapOrder);
}

export async function getOrder(id: number): Promise<(OrderRow & { items: OrderItemRow[] }) | null> {
  const db = await getDb();
  const r = await db
    .prepare(
      `SELECT o.*, (SELECT COALESCE(SUM(qty),0) FROM order_items i WHERE i.order_id = o.id) AS item_count
       FROM orders o WHERE o.id = ?`,
    )
    .get(id);
  if (!r) return null;
  const items = await db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all<OrderItemRow>(id);
  return { ...mapOrder(r), items };
}

export type OrderableVariant = { id: number; name: string; brand: string; shade: string; price: number; stock: number; image: string };

/** Every product shade, for adding items to an order from the admin panel. */
export async function listOrderableVariants(): Promise<OrderableVariant[]> {
  const db = await getDb();
  return db
    .prepare(
      `SELECT v.id, p.name, p.brand, s.name AS shade, p.price, v.stock, s.image
       FROM variants v JOIN products p ON p.id = v.product_id JOIN shades s ON s.id = v.shade_id
       WHERE p.status != 'Draft' ORDER BY p.brand, p.name, s.name`,
    )
    .all<OrderableVariant>();
}

function mapOrder(r: Row): OrderRow {
  return {
    id: r.id,
    number: r.number,
    customerName: r.customer_name,
    phone: r.phone,
    city: r.city,
    district: r.district,
    address: r.address,
    paymentMethod: r.payment_method,
    status: r.status,
    subtotal: r.subtotal,
    shipping: r.shipping,
    total: r.total,
    notes: r.notes ?? '',
    createdAt: r.created_at,
    itemCount: r.item_count,
  };
}

/* ---------------------------------------------------------------- helpers */
/** SQLite stores UTC "YYYY-MM-DD HH:MM:SS"; show it in Cairo time like the design ("Today, 11:20 AM"). */
export function formatWhen(sqlUtc: string): string {
  const d = new Date(sqlUtc.replace(' ', 'T') + 'Z');
  const tz = 'Africa/Cairo';
  const dayKey = (x: Date) => x.toLocaleDateString('en-CA', { timeZone: tz });
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86400000);
  const time = d.toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' });
  if (dayKey(d) === dayKey(now)) return `Today, ${time}`;
  if (dayKey(d) === dayKey(yesterday)) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { timeZone: tz, day: 'numeric', month: 'short' });
}
