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
  createdAt: string;
  itemCount: number;
};
export type OrderItemRow = {
  id: number;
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
export function listStoreProducts(): ProductCard[] {
  const rows = getDb()
    .prepare(`${PRODUCT_SELECT} WHERE p.status != 'Draft' ORDER BY p.sort, p.id`)
    .all() as Row[];
  return rows.map(mapCard);
}

export function listBestSellers(limit = 4): ProductCard[] {
  const rows = getDb()
    .prepare(`${PRODUCT_SELECT} WHERE p.status != 'Draft' AND p.best_seller = 1 ORDER BY p.id LIMIT ?`)
    .all(limit) as Row[];
  return rows.map(mapCard);
}

export function getStoreProductBySlug(slug: string): ProductDetail | null {
  const r = getDb().prepare(`${PRODUCT_SELECT} WHERE p.slug = ? AND p.status != 'Draft'`).get(slug) as Row | undefined;
  return r ? withDetail(r) : null;
}

export function getProductById(id: number): ProductDetail | null {
  const r = getDb().prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(id) as Row | undefined;
  return r ? withDetail(r) : null;
}

function withDetail(r: Row): ProductDetail {
  const db = getDb();
  const images = db
    .prepare('SELECT id, url FROM product_images WHERE product_id = ? ORDER BY sort, id')
    .all(r.id) as { id: number; url: string }[];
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
    variants: listVariants(r.id),
  };
}

export function listRelated(p: { id: number; collectionId: number | null; brand: string }, limit = 4): ProductCard[] {
  const all = listStoreProducts().filter((x) => x.id !== p.id);
  // Makeup / accessories: show the rest of their own section first.
  const same = all.filter((x) => (p.collectionId && x.collectionId === p.collectionId) || (!isLensBrand(p.brand) && x.brand === p.brand));
  const rest = all.filter((x) => !same.includes(x)).sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller));
  return [...same, ...rest].slice(0, limit);
}

export function listActiveCollections(): Collection[] {
  return listCollections().filter((c) => c.active);
}

/* ------------------------------------------------------------ collections */
export function listCollections(): Collection[] {
  const rows = getDb()
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.collection_id = c.id) AS product_count
       FROM collections c ORDER BY c.id`,
    )
    .all() as Row[];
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

export function getCollectionProductIds(collectionId: number): number[] {
  return (getDb().prepare('SELECT id FROM products WHERE collection_id = ?').all(collectionId) as Row[]).map((r) => r.id);
}

/* ----------------------------------------------------------------- shades */
export function listShades(): Shade[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM shades ORDER BY id').all() as Row[];
  const assigned = db
    .prepare(`SELECT v.shade_id, p.name, (v.available = 1 AND v.stock > 0) AS sellable FROM variants v JOIN products p ON p.id = v.product_id ORDER BY p.id`)
    .all() as Row[];
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    image: r.image,
    // A shade counts as "inactive" when it is assigned to products but none of those variants can be sold.
    active: !assigned.some((a) => a.shade_id === r.id) || assigned.some((a) => a.shade_id === r.id && a.sellable),
    products: assigned.filter((a) => a.shade_id === r.id).map((a) => a.name),
  }));
}

export function listVariants(productId: number): Variant[] {
  const rows = getDb()
    .prepare(
      `SELECT v.*, s.name AS shade_name, s.description AS shade_desc, s.image AS shade_image
       FROM variants v JOIN shades s ON s.id = v.shade_id
       WHERE v.product_id = ? ORDER BY v.id`,
    )
    .all(productId) as Row[];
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
export function listAdminProducts(): ProductCard[] {
  return (getDb().prepare(`${PRODUCT_SELECT} ORDER BY p.id`).all() as Row[]).map(mapCard);
}

export function getAdminStats() {
  const db = getDb();
  const n = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
  return {
    products: n('SELECT COUNT(*) n FROM products'),
    activeProducts: n("SELECT COUNT(*) n FROM products WHERE status = 'Active'"),
    collections: n('SELECT COUNT(*) n FROM collections'),
    collectionNames: (db.prepare('SELECT name FROM collections ORDER BY id').all() as Row[]).map((r) =>
      String(r.name).replace(/ Collection$/, ''),
    ),
    shades: n('SELECT COUNT(*) n FROM shades'),
    outOfStockVariants: n('SELECT COUNT(*) n FROM variants v WHERE NOT (v.available = 1 AND v.stock > 0)'),
    pendingOrders: n("SELECT COUNT(*) n FROM orders WHERE status = 'Pending'"),
    orders: n('SELECT COUNT(*) n FROM orders'),
  };
}

export function listRecentlyAdded(limit = 3): ProductCard[] {
  return (getDb().prepare(`${PRODUCT_SELECT} ORDER BY p.created_at DESC, p.id DESC LIMIT ?`).all(limit) as Row[]).map(mapCard);
}

export function listRecentlyUpdated(limit = 3): (ProductCard & { variantsOut: number })[] {
  const rows = getDb()
    .prepare(
      `SELECT * FROM (${PRODUCT_SELECT} ORDER BY p.updated_at DESC, p.id DESC LIMIT ?)`,
    )
    .all(limit) as Row[];
  const db = getDb();
  return rows.map((r) => ({
    ...mapCard(r),
    variantsOut: (db
      .prepare('SELECT COUNT(*) n FROM variants v WHERE v.product_id = ? AND NOT (v.available = 1 AND v.stock > 0)')
      .get(r.id) as { n: number }).n,
  }));
}

export function listBrands(): string[] {
  const brands = (getDb().prepare("SELECT DISTINCT brand FROM products WHERE brand != '' AND status != 'Draft' ORDER BY brand").all() as Row[]).map(
    (r) => r.brand as string,
  );
  // Lens brands first, then Makeup, then Accessories.
  return [...brands.filter(isLensBrand), ...[MAKEUP, ACCESSORIES].filter((b) => brands.includes(b))];
}

/* ----------------------------------------------------------------- brands */
export type BrandSummary = { name: string; slug: string; image: string; lensCount: number; colorCount: number; minPrice: number };

export function listBrandSummaries(): BrandSummary[] {
  const byBrand = new Map<string, ProductCard[]>();
  for (const p of listStoreProducts()) {
    if (!p.brand || !isLensBrand(p.brand)) continue;
    byBrand.set(p.brand, [...(byBrand.get(p.brand) ?? []), p]);
  }
  return [...byBrand.entries()]
    .map(([name, ps]) => ({
      name,
      slug: slugify(name),
      image: ps[0].image,
      lensCount: ps.length,
      colorCount: ps.reduce((n, p) => n + p.totalShades, 0),
      minPrice: Math.min(...ps.map((p) => p.price)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Every lens of a brand with all of its colors (variants), for the brand page. */
export function getBrandCatalog(slug: string): { name: string; slug: string; products: ProductDetail[] } | null {
  const list = listStoreProducts().filter((p) => p.brand && slugify(p.brand) === slug);
  if (!list.length) return null;
  const products = list.map((p) => getProductById(p.id)).filter((p): p is ProductDetail => !!p);
  return { name: list[0].brand, slug, products };
}

/* ----------------------------------------------------------------- orders */
export function listOrders(): OrderRow[] {
  const rows = getDb()
    .prepare(
      `SELECT o.*, (SELECT COALESCE(SUM(qty),0) FROM order_items i WHERE i.order_id = o.id) AS item_count
       FROM orders o ORDER BY o.id DESC`,
    )
    .all() as Row[];
  return rows.map(mapOrder);
}

export function getOrder(id: number): (OrderRow & { items: OrderItemRow[] }) | null {
  const db = getDb();
  const r = db
    .prepare(
      `SELECT o.*, (SELECT COALESCE(SUM(qty),0) FROM order_items i WHERE i.order_id = o.id) AS item_count
       FROM orders o WHERE o.id = ?`,
    )
    .get(id) as Row | undefined;
  if (!r) return null;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all(id) as OrderItemRow[];
  return { ...mapOrder(r), items };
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
