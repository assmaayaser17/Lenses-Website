import { createClient, type Client, type InArgs, type InValue, type ResultSet, type Transaction } from '@libsql/client';
import fs from 'node:fs';
import path from 'node:path';

/* The database is SQLite either way:
   - TURSO_DATABASE_URL set (Vercel / production): a hosted Turso (libSQL) database.
   - otherwise (local dev): the file data/shama.db (or DATABASE_PATH).        */
const REMOTE_URL = process.env.TURSO_DATABASE_URL;
const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'shama.db');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS collections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  short_desc TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL,
  orig_price INTEGER,
  image TEXT NOT NULL DEFAULT '',
  collection_id INTEGER REFERENCES collections(id) ON DELETE SET NULL,
  color TEXT NOT NULL DEFAULT 'Hazel',
  status TEXT NOT NULL DEFAULT 'Active',
  best_seller INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0,
  lens_type TEXT NOT NULL DEFAULT '',
  material TEXT NOT NULL DEFAULT '',
  water_content TEXT NOT NULL DEFAULT '',
  diameter TEXT NOT NULL DEFAULT '',
  base_curve TEXT NOT NULL DEFAULT '',
  duration TEXT NOT NULL DEFAULT '',
  powers TEXT NOT NULL DEFAULT '',
  vision TEXT NOT NULL DEFAULT '',
  effect TEXT NOT NULL DEFAULT '',
  last_change TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS product_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS shades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  shade_id INTEGER NOT NULL REFERENCES shades(id) ON DELETE CASCADE,
  sku TEXT NOT NULL UNIQUE,
  stock INTEGER NOT NULL DEFAULT 0,
  available INTEGER NOT NULL DEFAULT 1,
  UNIQUE(product_id, shade_id)
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  address TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  subtotal INTEGER NOT NULL,
  shipping INTEGER NOT NULL,
  total INTEGER NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER,
  variant_id INTEGER,
  name TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  shade TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL,
  qty INTEGER NOT NULL,
  image TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_products_collection ON products(collection_id);
CREATE INDEX IF NOT EXISTS idx_variants_product ON variants(product_id);
CREATE INDEX IF NOT EXISTS idx_variants_shade ON variants(shade_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE TABLE IF NOT EXISTS brands (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS uploads (
  name TEXT PRIMARY KEY,
  mime TEXT NOT NULL,
  data BLOB NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
type Executor = Pick<Client, 'execute'> | Transaction;

/** better-sqlite3-style statements (`.get / .all / .run`), but async. */
export type Statement = {
  get<T = Row>(...args: unknown[]): Promise<T | undefined>;
  all<T = Row>(...args: unknown[]): Promise<T[]>;
  run(...args: unknown[]): Promise<{ changes: number; lastInsertRowid: number }>;
};
export type Db = {
  prepare(sql: string): Statement;
  /** Runs fn inside a write transaction (committed on success, rolled back on error). */
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>;
};

/** One plain object argument = named parameters (@name); otherwise positional (?). */
function toArgs(args: unknown[]): InArgs {
  const a = args[0];
  if (args.length === 1 && a && typeof a === 'object' && !Array.isArray(a) && !(a instanceof Uint8Array) && !(a instanceof ArrayBuffer))
    return a as Record<string, InValue>;
  return args as InValue[];
}

const plain = (rs: ResultSet): Row[] => rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, r[i]])));

function wrap(ex: Executor, client?: Client): Db {
  const exec = (sql: string, args: unknown[]) => ex.execute({ sql, args: toArgs(args) });
  return {
    prepare: (sql) => ({
      get: async <T>(...args: unknown[]) => plain(await exec(sql, args))[0] as T | undefined,
      all: async <T>(...args: unknown[]) => plain(await exec(sql, args)) as T[],
      run: async (...args: unknown[]) => {
        const rs = await exec(sql, args);
        return { changes: rs.rowsAffected, lastInsertRowid: Number(rs.lastInsertRowid ?? 0) };
      },
    }),
    transaction: async (fn) => {
      if (!client) return fn(wrap(ex)); // already inside one
      const tx = await client.transaction('write');
      try {
        const out = await fn(wrap(tx));
        await tx.commit();
        return out;
      } catch (e) {
        await tx.rollback();
        throw e;
      } finally {
        tx.close();
      }
    },
  };
}

async function open(): Promise<Db> {
  let client: Client;
  if (REMOTE_URL) client = createClient({ url: REMOTE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
  else {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    client = createClient({ url: `file:${DB_PATH}` });
    await client.execute('PRAGMA journal_mode = WAL');
  }
  await client.executeMultiple(SCHEMA);
  // lightweight migrations for databases created before a column existed
  const cols = (await client.execute('PRAGMA table_info(products)')).rows.map((r) => String(r.name));
  for (const c of ['vision', 'effect']) if (!cols.includes(c)) await client.execute(`ALTER TABLE products ADD COLUMN ${c} TEXT NOT NULL DEFAULT ''`);
  const orderCols = (await client.execute('PRAGMA table_info(orders)')).rows.map((r) => String(r.name));
  if (!orderCols.includes('notes')) await client.execute("ALTER TABLE orders ADD COLUMN notes TEXT NOT NULL DEFAULT ''");
  // every lens brand used by a product gets a row in brands (makeup & accessories have their own admin page)
  await client.execute(
    "INSERT OR IGNORE INTO brands (name) SELECT DISTINCT brand FROM products WHERE brand != '' AND brand NOT IN ('Makeup', 'Accessories')",
  );
  return wrap(client, client);
}

const g = globalThis as unknown as { __shamaDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!g.__shamaDb) g.__shamaDb = open().catch((e) => {
    g.__shamaDb = undefined; // retry on the next request
    throw e;
  });
  return g.__shamaDb;
}

export { slugify } from './slug';
