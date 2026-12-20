/* Seeds the database with the Lenses Shama catalog.
   Usage:  npm run db:seed         (empty database: full seed · otherwise only adds real lenses whose slug is new)
           npm run db:reset        (wipes everything and seeds again)
           tsx scripts/seed.ts --if-empty   (server start on Railway: seeds only a brand-new database) */
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getDb } from '../lib/db';
import { IMG } from '../lib/images';

async function main() {
const reset = process.argv.includes('--reset');
const demo = process.argv.includes('--demo'); // also load the sample catalog from the design
const dbFile = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'shama.db');
if (reset && process.env.TURSO_DATABASE_URL) throw new Error('--reset only works on the local database file, not on Turso.');
if (reset) for (const f of [dbFile, dbFile + '-wal', dbFile + '-shm']) if (fs.existsSync(f)) fs.rmSync(f);

const db = await getDb();
const existing = ((await db.prepare('SELECT COUNT(*) n FROM products').get<{ n: number }>()) as { n: number }).n;
const fresh = existing === 0; // on a non-empty database only new real lenses are added; nothing is changed or removed
// --if-empty (used when the server starts): seed a brand-new database only, never touch an existing one.
if (process.argv.includes('--if-empty') && !fresh) {
  console.log('Database already has products — seed skipped.');
  process.exit(0);
}

const iso = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');
const daysAgo = (n: number, h = 10, m = 0) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  d.setUTCHours(h, m, 0, 0);
  return iso(d);
};
// "Today, 11:20 AM" in Cairo time (UTC+2 in winter, +3 in summer) — close enough for sample data
const today1120 = () => {
  const d = new Date();
  d.setUTCHours(9, 20, 0, 0);
  if (d.getTime() > Date.now()) d.setUTCDate(d.getUTCDate() - 1);
  return iso(d);
};

/* ------------------------------------------------------------ collections */
const demoCollections = [
  { slug: 'natural', name: 'Natural Collection', description: 'Subtle, everyday shades crafted to blend effortlessly with dark eyes.', image: IMG.lightHazel },
  { slug: 'gray', name: 'Gray Collection', description: 'Cool silver, misty slate, and signature editorial gray tones.', image: IMG.silverMist },
  { slug: 'warm', name: 'Warm Collection', description: 'Sunlit hazel, caramel brown, and golden honey hues with warmth.', image: IMG.caramel },
  { slug: 'bold', name: 'Bold Collection', description: 'Expressive ocean blues and olive greens for statement looks.', image: IMG.blue },
];

/* ----------------------------------------------------------------- shades */
const demoShades: Record<string, { description: string; image: string }> = {
  'Light Hazel': { description: 'Soft limbal ring with natural sunlit blend.', image: IMG.lightHazel },
  'Warm Hazel': { description: 'Rich warm hazel tone for dark brown eyes.', image: IMG.hazel },
  'Honey Hazel': { description: 'Golden honey radiance with gentle warmth.', image: IMG.honey },
  'Caramel Brown': { description: 'Deep amber caramel for everyday elegance.', image: IMG.caramel },
  'Natural Brown': { description: 'Soft chocolate definition with subtle depth.', image: IMG.brown },
  'Secret Gray': { description: 'Balanced cool gray with natural transition.', image: IMG.gray },
  'Silver Gray': { description: 'Luminous misty silver editorial finish.', image: IMG.silverMist },
  'Dolly Gray': { description: 'Crisp dolly-inspired cool slate gray.', image: IMG.gray },
  'Olive Green': { description: 'Earthy olive green with warm undertone.', image: IMG.green },
  'Emerald Green': { description: 'Vibrant botanical green statement shade.', image: IMG.green },
  'Ocean Blue': { description: 'Clear oceanic blue with refined contrast.', image: IMG.blue },
  'Dolly Blue': { description: 'Soft sky blue with a gentle limbal definition.', image: IMG.blue },
};

/* --------------------------------------------------------------- products */
type V = [shade: string, sku: string, stock: number, available?: boolean];
type P = {
  slug: string; sku: string; name: string; brand: string; collection: string; color: string;
  price: number; orig?: number; image: string; status?: string; best?: boolean; sort: number;
  short: string; desc: string; extra?: string[]; variants: V[];
  created: string; updated?: string; change?: string;
};

// Listed in the same order as the admin "Products" table. `sort` is the storefront (Shop All) order.
const demoProducts: P[] = [
  { slug: 'hazel-wonder', sku: 'LS-HZ-001', name: 'Hazel Wonder', brand: 'Solotica', collection: 'warm', color: 'Hazel', price: 780, orig: 880, image: IMG.hazel, best: true, sort: 9,
    short: 'Sunlit hazel tones crafted to blend effortlessly with dark brown eyes.',
    desc: 'A luminous, multi-tonal hazel lens designed to soften dark brown irises with warm amber undertones and a delicate outer ring.',
    extra: [IMG.lightHazel, IMG.honey, IMG.packaging],
    variants: [['Warm Hazel', 'LS-HZ-001-WH', 14], ['Light Hazel', 'LS-HZ-001-LH', 16], ['Honey Hazel', 'LS-HZ-001-HH', 4]],
    created: daysAgo(40), updated: today1120(), change: 'Updated 3 shades' },
  { slug: 'secret-gray', sku: 'LS-SG-002', name: 'Secret Gray', brand: 'Fresh Lady', collection: 'gray', color: 'Gray', price: 650, orig: 750, image: IMG.gray, best: true, sort: 4,
    short: 'Our signature editorial gray, cool and misty.',
    desc: 'Our signature @lenses_shama editorial gray: a cool, misty tone that brightens dark eyes with natural depth.',
    variants: [['Secret Gray', 'LS-SG-002-SG', 30], ['Silver Gray', 'LS-SG-002-SL', 18]],
    created: daysAgo(38), updated: daysAgo(1, 13, 5), change: 'Updated price to 650 EGP' },
  { slug: 'dolly-blue', sku: 'LS-DB-003', name: 'Dolly Blue', brand: 'Fresh Lady', collection: 'bold', color: 'Blue', price: 640, image: IMG.blue, best: true, sort: 11,
    short: 'Soft yet expressive sky blue for camera-ready clarity.',
    desc: 'Soft yet expressive sky-blue coverage with a gentle limbal definition for camera-ready clarity.',
    variants: [['Dolly Blue', 'LS-DB-003-DB', 22], ['Ocean Blue', 'LS-DB-003-OB', 15]], created: daysAgo(36) },
  { slug: 'olive-glow', sku: 'LS-OG-004', name: 'Olive Glow', brand: 'Bella Elite', collection: 'bold', color: 'Green', price: 710, image: IMG.green, best: true, sort: 12,
    short: 'Earthy olive green with warm golden flecks.',
    desc: 'Earthy olive green blended with warm golden flecks for a rich, natural-looking emerald finish.',
    variants: [['Olive Green', 'LS-OG-004-OL', 18], ['Emerald Green', 'LS-OG-004-EM', 0, false]],
    created: daysAgo(34), updated: daysAgo(5, 12, 0), change: 'Emerald Green marked Out of Stock' },
  { slug: 'soft-hazel', sku: 'LS-SH-005', name: 'Soft Hazel', brand: 'Bella Elite', collection: 'natural', color: 'Hazel', price: 680, image: IMG.lightHazel, sort: 1,
    short: 'A soft, everyday hazel that melts into dark brown eyes.',
    desc: 'A gentle hazel with a soft limbal ring, made for everyday wear and a natural, sun-warmed blend on dark brown eyes.',
    variants: [['Light Hazel', 'LS-SH-005-LH', 20], ['Warm Hazel', 'LS-SH-005-WH', 12]], created: daysAgo(4, 9, 30) },
  { slug: 'natural-brown', sku: 'LS-NB-006', name: 'Natural Brown', brand: 'Amara', collection: 'natural', color: 'Brown', price: 620, image: IMG.brown, sort: 2,
    short: 'Soft chocolate definition with subtle depth.',
    desc: 'A rich, natural brown that adds quiet definition and depth to your iris without looking obvious.',
    variants: [['Natural Brown', 'LS-NB-006-NB', 25], ['Caramel Brown', 'LS-NB-006-CB', 14]], created: daysAgo(30) },
  { slug: 'pure-honey', sku: 'LS-PH-007', name: 'Pure Honey', brand: 'FreshLook', collection: 'natural', color: 'Honey', price: 590, image: IMG.honey, sort: 3,
    short: 'Golden honey warmth for a subtle glow.',
    desc: 'A clear golden honey tone that catches daylight and warms the eye with an effortless, softly brightened finish.',
    variants: [['Honey Hazel', 'LS-PH-007-HH', 19], ['Caramel Brown', 'LS-PH-007-CB', 11]], created: daysAgo(28) },
  { slug: 'silver-mist', sku: 'LS-SM-008', name: 'Silver Mist', brand: 'Desio', collection: 'gray', color: 'Gray', price: 740, image: IMG.silverMist, sort: 5,
    short: 'Luminous misty silver with a crisp finish.',
    desc: 'A cool, luminous gray with a misty silver finish — our most editorial gray for a crisp, camera-ready look.',
    variants: [['Silver Gray', 'LS-SM-008-SG', 17], ['Secret Gray', 'LS-SM-008-SC', 13]], created: daysAgo(26) },
  { slug: 'dolly-gray', sku: 'LS-DG-009', name: 'Dolly Gray', brand: 'Fresh Lady', collection: 'gray', color: 'Gray', price: 640, image: IMG.gray, sort: 6,
    short: 'Crisp dolly-inspired cool slate gray.',
    desc: 'A cool slate gray with a defined outer ring, inspired by our most-requested Dolly look.',
    variants: [['Dolly Gray', 'LS-DG-009-DG', 21], ['Secret Gray', 'LS-DG-009-SC', 10]], created: daysAgo(24) },
  { slug: 'honey-glow', sku: 'LS-HG-010', name: 'Honey Glow', brand: 'Bella Elite', collection: 'warm', color: 'Honey', price: 690, image: IMG.honey, sort: 7,
    short: 'Warm gold, softly brightening.',
    desc: 'A sunlit warm gold with a softly brightening finish that flatters dark brown eyes in natural daylight.',
    variants: [['Honey Hazel', 'LS-HG-010-HH', 16], ['Warm Hazel', 'LS-HG-010-WH', 9]], created: daysAgo(22) },
  { slug: 'caramel-brown', sku: 'LS-CB-011', name: 'Caramel Brown', brand: 'Amara', collection: 'warm', color: 'Brown', price: 630, image: IMG.caramel, sort: 8,
    short: 'Rich amber for everyday wear.',
    desc: 'Deep amber caramel for everyday elegance — a warm, golden-brown shade that enhances natural iris depth.',
    variants: [['Caramel Brown', 'LS-CB-011-CB', 24], ['Natural Brown', 'LS-CB-011-NB', 15]], created: daysAgo(2, 15, 0) },
  { slug: 'ocean-blue', sku: 'LS-OB-012', name: 'Ocean Blue', brand: 'Desio', collection: 'bold', color: 'Blue', price: 720, image: IMG.blue, status: 'Out of Stock', sort: 10,
    short: 'Clear oceanic blue with refined contrast.',
    desc: 'A clear oceanic blue with refined contrast for a bold yet polished statement look.',
    variants: [['Ocean Blue', 'LS-OB-012-OB', 0, false], ['Dolly Blue', 'LS-OB-012-DB', 9]], created: daysAgo(6, 11, 0) },
];

const collections = demo && fresh ? demoCollections : [];
const shades = demo && fresh ? demoShades : {};
const products = demo && fresh ? demoProducts : [];

/* --------------------------------------------------------- real catalog */
// Photos live in /public/images/lenses/<brand-folder>/<slug>.jpg (+ <slug>-2.jpg for the second photo).
type Real = {
  dir: string; slug: string; sku: string; name: string; brand: string; color: string; price: number; best?: boolean;
  diameter: string; vision: string; effect: string; duration: string;
  colors: { shade: string; file: string; sku: string; stock: number }[];
  desc?: string; // overrides the spec line (accessories)
  about?: string; // plain description instead of the spec line (makeup)
  draft?: boolean; // added hidden (e.g. no photo yet)
};
const REAL_STOCK = 10; // placeholder until real stock counts are entered in the admin
// One product per lens + color, named in full exactly like the photo files
// (e.g. "Breeze Light Blue", not just "Breeze"). The slug doubles as the image file name.
type Spec = Pick<Real, 'diameter' | 'vision' | 'effect' | 'duration'>;
const brandLens = (brand: string, dir: string, price: number) =>
  (name: string, slug: string, sku: string, color: string, spec: Spec, best = false): Real => ({
    dir, slug, sku, name, brand, color, price, best, ...spec,
    colors: [{ shade: name, file: slug, sku: `${sku}-V`, stock: REAL_STOCK }],
  });

/* Urban Layer — 750 EGP */
const ul = brandLens('Urban Layer', '/images/lenses/urban-layer', 750);
const GOSH: Spec = { diameter: '14.2 mm', vision: 'Clear vision', effect: 'Eye-enlarging effect', duration: 'Yearly' };
const ANGLES: Spec = { diameter: '14.2 mm', vision: 'Slightly blurry vision', effect: 'Eye-enlarging effect', duration: 'Yearly' };
const BREEZE: Spec = { diameter: '14.2 mm', vision: 'Slightly blurry vision', effect: 'Eye-sized', duration: 'Yearly' };
const MONACO: Spec = { diameter: '14.2 mm', vision: 'Very slightly blurry, almost clear vision', effect: 'Eye-sized', duration: 'Yearly' };
const PASSION: Spec = { diameter: '14.2 mm', vision: 'Slightly blurry vision', effect: 'Eye-sized', duration: 'Yearly' };
const GEMINI: Spec = { diameter: '14.2 mm', vision: 'Slightly blurry vision', effect: 'Eye-enlarging effect', duration: 'Yearly' };
// No description was provided for Cleopatra yet — specs left blank on purpose.
const CLEOPATRA: Spec = { diameter: '', vision: '', effect: '', duration: 'Yearly' };

/* Fresh Lady — 200 EGP, monthly. [name exactly as the photo file, color family, optional slug override] */
const FL_DIR = '/images/lenses/fresh-lady';
const flSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Spec shorthands: [diameter, vision, effect]
type FlSpec = [string, string, string];
const C_SIZED: FlSpec = ['14.2 mm', 'Clear vision', 'Eye-sized'];
const C_ENL: FlSpec = ['14.2 mm', 'Clear vision', 'Eye-enlarging effect'];
const B_SIZED: FlSpec = ['14.2 mm', 'Slightly blurry vision', 'Eye-sized'];
const B_ENL: FlSpec = ['14.2 mm', 'Slightly blurry vision', 'Eye-enlarging effect'];
const C_ENL_145: FlSpec = ['14.5 mm', 'Clear vision', 'Eye-enlarging effect'];
const PREMIUM: FlSpec = ['14 mm', 'Clear vision', ''];
const FRESH_LADY: Real[] = ([
  ['Bassia Gray', 'Gray', C_ENL], ['Blue Gray', 'Blue', C_SIZED], ['Breeze Gray', 'Gray', B_SIZED, 'fresh-lady-breeze-gray'],
  ['Bronze', 'Honey', C_ENL_145], ['Brown Hazel', 'Hazel', C_SIZED], ['Capri', 'Gray', C_SIZED], ['Chestnut', 'Hazel', C_SIZED],
  ['Cleopatra Gray', 'Gray', B_ENL], ['Cleopatra Green', 'Green', B_ENL], ['Dark Sepia', 'Brown', C_ENL],
  ['Dawn Brown', 'Brown', C_ENL_145], ['Dawn Gray', 'Gray', C_ENL_145], ['Dawn Green', 'Green', C_ENL_145],
  ['Dolly Staice', 'Blue', C_ENL], ['Emerald Green', 'Green', C_ENL_145], ['Fog Fantasy', 'Gray', C_SIZED],
  ['Galaxy Green', 'Green', C_SIZED], ['Gem Green', 'Green', C_SIZED], ['Green Gray', 'Gray', C_ENL], ['Lolite', 'Gray', C_SIZED],
  ['Marble', 'Brown', C_SIZED], ['Mirage Blue', 'Blue', C_SIZED], ['Mirage Gray', 'Gray', C_SIZED], ['Ocre', 'Hazel', C_SIZED],
  ['Premium Gray', 'Gray', PREMIUM], ['Premium Green', 'Green', PREMIUM], ['Russian Blue', 'Blue', C_SIZED],
  ['Russian Brown', 'Honey', C_SIZED], ['Sepia', 'Brown', C_SIZED], ['Siri Brown', 'Brown', B_ENL], ['Siri Green', 'Green', B_ENL],
] as [string, string, FlSpec, string?][]).map(([name, color, [diameter, vision, effect], slug]) => {
  const file = flSlug(name);
  const sku = `FL-${file.toUpperCase()}`;
  return {
    dir: FL_DIR, slug: slug ?? file, sku, name, brand: 'Fresh Lady Monthly', color, price: 200,
    diameter, vision, effect, duration: 'Monthly',
    colors: [{ shade: name, file, sku: `${sku}-V`, stock: REAL_STOCK }],
  };
});

/* Nana — 250 EGP, monthly */
const NANA: Real[] = ([
  ['Cat Green', 'Green', { vision: 'Clear vision', effect: 'Eye-enlarging effect' }],
  ['Gloria', 'Hazel', { vision: 'Clear vision', effect: 'Eye-sized' }],
  ['Space Brown', 'Brown', { vision: 'Clear vision', effect: 'Eye-enlarging effect' }],
  ['Siri Green', 'Green', { vision: 'Slightly blurry vision', effect: 'Eye-enlarging effect' }, 'nana-siri-green'],
] as [string, string, Pick<Spec, 'vision' | 'effect'>, string?][]).map(([name, color, spec, slug]) => {
  const file = flSlug(name);
  const sku = `NANA-${file.toUpperCase()}`;
  return {
    dir: '/images/lenses/nana', slug: slug ?? file, sku, name, brand: 'Nana', color, price: 250,
    diameter: '14.2 mm', duration: 'Monthly', ...spec,
    colors: [{ shade: name, file, sku: `${sku}-V`, stock: REAL_STOCK }],
  };
});

/* Eqqual Berre — 250 EGP, monthly. Slugs are brand-prefixed: several names also exist in other brands. */
const EQQUAL_BERRE: Real[] = ([
  ['Breeze Green', 'Green', { vision: 'Slightly blurry vision', effect: 'Eye-sized' }],
  ['Cleopatra Gray', 'Gray', { vision: 'Slightly blurry vision', effect: 'Eye-enlarging effect' }],
  ['Breeze Hazel', 'Hazel', { vision: 'Slightly blurry vision', effect: 'Eye-sized' }],
  ['Cleopatra Sky Blue', 'Blue', { vision: 'Clear vision', effect: 'Eye-enlarging effect' }],
  ['Cleopatra Hazel', 'Hazel', { vision: 'Clear vision', effect: 'Eye-enlarging effect' }],
  ['Breeze Gray', 'Gray', { vision: 'Slightly blurry vision', effect: 'Eye-sized' }],
  ['Monaliza Blue', 'Blue', { vision: 'Clear vision', effect: 'Eye-sized' }],
] as [string, string, Pick<Spec, 'vision' | 'effect'>][]).map(([name, color, spec]) => {
  const file = flSlug(name);
  const sku = `EB-${file.toUpperCase()}`;
  return {
    dir: '/images/lenses/eqqual-berre', slug: `eqqual-berre-${file}`, sku, name, brand: 'Eqqual Berre', color, price: 250,
    diameter: '14.2 mm', duration: 'Monthly', ...spec,
    colors: [{ shade: name, file, sku: `${sku}-V`, stock: REAL_STOCK }],
  };
});

/* Dasio — 350 EGP, monthly. "Deep brwon" photo file corrected to "Deep Brown". */
const DASIO: Real[] = ([
  ['Wild Green', 'Green'],
  ['Delicious Honey', 'Honey'],
  ['Deep Brown', 'Brown'],
  ['Precious Gray', 'Gray'],
  ['Desio Rebel Gray', 'Gray'],
  ['Bold Gray', 'Gray'],
  ['Romantic Blue', 'Blue'],
] as [string, string][]).map(([name, color]) => {
  const file = flSlug(name);
  const sku = `DS-${file.toUpperCase()}`;
  return {
    dir: '/images/lenses/dasio', slug: `dasio-${file}`, sku, name, brand: 'Dasio', color, price: 350,
    diameter: '14.2 mm', vision: 'Clear vision', effect: 'Eye-enlarging effect', duration: 'Monthly',
    colors: [{ shade: name, file, sku: `${sku}-V`, stock: REAL_STOCK }],
  };
});

/* Fresh Lady Yearly — 600 EGP, yearly. Its own brand, separate from the monthly Fresh Lady line. */
const FRESH_LADY_YEARLY: Real[] = ([
  ['Cold Tea Brown', 'Brown', { vision: 'Clear vision', effect: 'Eye-sized' }],
  ['Emerald Spell', 'Green', { vision: 'Clear vision', effect: 'Eye-enlarging effect' }],
  ['Secret Gray', 'Gray', { vision: 'Clear vision', effect: 'Eye-enlarging effect' }],
  ['Glaze Brown', 'Brown', { diameter: '14.5 mm', vision: 'Clear vision', effect: 'Eye-enlarging effect' }],
  ['Secret Brown', 'Brown', { vision: 'Clear vision', effect: 'Eye-enlarging effect' }],
  ['Premium Blue Sugra', 'Blue', { vision: 'Clear vision', effect: 'Eye-sized' }],
] as [string, string, Partial<Spec>][]).map(([name, color, spec]) => {
  const file = flSlug(name);
  const sku = `FLY-${file.toUpperCase()}`;
  return {
    dir: '/images/lenses/fresh-lady-yearly', slug: `fresh-lady-${file}`, sku, name, brand: 'Fresh Lady Yearly', color, price: 600,
    diameter: '14.2 mm', vision: '', effect: '', duration: 'Yearly', ...spec,
    colors: [{ shade: name, file, sku: `${sku}-V`, stock: REAL_STOCK }],
  };
});

/* Wonder Look — 300 EGP */
const wl = brandLens('Wonder Look', '/images/lenses/wonder-look', 300);
const realProducts: Real[] = [
  ul('Gosh n Gray', 'gosh-n-gray', 'UL-GOSH-GR', 'Gray', GOSH, true),
  ul('Angles n Gray', 'angles-n-gray', 'UL-ANGLES-GR', 'Gray', ANGLES),
  ul('Breeze Hazel', 'breeze-hazel', 'UL-BREEZE-HZ', 'Hazel', BREEZE, true),
  ul('Breeze Light Blue', 'breeze-light-blue', 'UL-BREEZE-LB', 'Blue', BREEZE),
  ul('Breeze Gray', 'breeze-gray', 'UL-BREEZE-GR', 'Gray', BREEZE),
  ul('Monaco Blue', 'monaco-blue', 'UL-MONACO-BL', 'Blue', MONACO),
  ul('Passion Gray', 'passion-gray', 'UL-PASSION-GR', 'Gray', PASSION),
  ul('Gemini Gray', 'gemini-gray', 'UL-GEMINI-GR', 'Gray', GEMINI),
  ul('Cleopatra Sky Blue', 'cleopatra-sky-blue', 'UL-CLEOPATRA-SB', 'Blue', CLEOPATRA),
  // Wonder Look — 300 EGP (duration not provided yet)
  wl('Navy', 'navy', 'WL-NAVY', 'Blue', { diameter: '14.2 mm', vision: 'Clear vision', effect: 'Eye-sized', duration: '' }),
  wl('Sand', 'sand', 'WL-SAND', 'Hazel', { diameter: '14.2 mm', vision: 'Clear vision', effect: 'Eye-enlarging effect', duration: '' }),
  wl('Blond', 'blond', 'WL-BLOND', 'Brown', { diameter: '14.2 mm', vision: 'Clear vision', effect: 'Eye-sized', duration: '' }),
  // Fresh Lady — monthly, 200 EGP.
  ...FRESH_LADY,
  // Nana — monthly, 250 EGP. "Space brwon" photo file corrected to "Space Brown".
  ...NANA,
  // Eqqual Berre — monthly, 250 EGP.
  ...EQQUAL_BERRE,
  // Dasio — monthly, 350 EGP.
  ...DASIO,
  // Fresh Lady yearly — 600 EGP.
  ...FRESH_LADY_YEARLY,
  // Accessories — 50 EGP. Description lines become the "What's in the Box" list.
  {
    dir: '/images/accessories', slug: 'magic-box', sku: 'ACC-MAGIC-BOX', name: 'Magic Box', brand: 'Accessories', color: '', price: 50,
    diameter: '', vision: '', effect: '', duration: '',
    desc: 'Contact Lens Case\nContact Lens Insertion & Removal Tools',
    colors: [{ shade: 'Magic Box', file: 'magic-box', sku: 'ACC-MAGIC-BOX-V', stock: REAL_STOCK }],
  },
  {
    dir: '/images/accessories', slug: 'lens-case', sku: 'ACC-LENS-CASE', name: 'Lens Case', brand: 'Accessories', color: '', price: 15,
    diameter: '', vision: '', effect: '', duration: '',
    desc: 'Contact Lens Case',
    colors: [{ shade: 'Lens Case', file: 'lens-case', sku: 'ACC-LENS-CASE-V', stock: REAL_STOCK }],
  },
  // Makeup — its own section (/brand/makeup). The real brand is part of the product name.
  {
    dir: '/images/makeup', slug: 'cybele-3d-mascara', sku: 'MU-CYBELE-3D-MASCARA', name: 'Cybele Extra Volume 3D Mascara', brand: 'Makeup', color: '', price: 360,
    diameter: '', vision: '', effect: '', duration: '',
    about: 'Extra Volume 3D Mascara — 01 Dark Black',
    colors: [{ shade: '01 Dark Black', file: 'cybele-3d-mascara', sku: 'MU-CYBELE-3D-MASCARA-V', stock: REAL_STOCK }],
  },
  {
    dir: '/images/makeup', slug: 'might-cinema-blusher', sku: 'MU-MIGHT-CINEMA-BLUSHER', name: 'Might Cinema Blusher', brand: 'Makeup', color: '', price: 240,
    diameter: '', vision: '', effect: '', duration: '',
    about: '4 shades long lasting matte blusher',
    colors: [{ shade: 'Might Cinema Blusher', file: 'might-cinema-blusher', sku: 'MU-MIGHT-CINEMA-BLUSHER-V', stock: REAL_STOCK }],
  },
  {
    dir: '/images/makeup', slug: 'might-cinema-highlighter', sku: 'MU-MIGHT-CINEMA-HIGHLIGHTER', name: 'Might Cinema Matte Highlighter 4 Colors', brand: 'Makeup', color: '', price: 240,
    diameter: '', vision: '', effect: '', duration: '',
    about: 'Matte highlighter palette — 4 colors',
    colors: [{ shade: 'Might Cinema Matte Highlighter', file: 'might-cinema-highlighter', sku: 'MU-MIGHT-CINEMA-HIGHLIGHTER-V', stock: REAL_STOCK }],
  },
];

const SPEC = {
  lens_type: 'Soft Colored Cosmetic',
  material: 'Polymacon (Sample)',
  water_content: '38% (Sample)',
  diameter: '14.2 mm (Sample)',
  base_curve: '8.6 mm (Sample)',
  duration: '3–6 Months (Sample)',
  powers: 'Plano (0.00) — verify availability before ordering',
};

await db.transaction(async (db) => {
  const colId: Record<string, number> = {};
  for (const c of collections) {
    colId[c.slug] = (
      await db.prepare('INSERT INTO collections (slug, name, description, image, active) VALUES (?,?,?,?,1)').run(c.slug, c.name, c.description, c.image)
    ).lastInsertRowid;
  }
  const shadeId: Record<string, number> = {};
  for (const [name, s] of Object.entries(shades)) {
    shadeId[name] = (await db.prepare('INSERT INTO shades (name, description, image, active) VALUES (?,?,?,1)').run(name, s.description, s.image)).lastInsertRowid;
  }
  for (const p of products) {
    const pid = (
      await db
        .prepare(
          `INSERT INTO products (slug, sku, name, brand, short_desc, description, price, orig_price, image, collection_id, color, status, best_seller, sort,
             lens_type, material, water_content, diameter, base_curve, duration, powers, last_change, created_at, updated_at)
           VALUES (@slug,@sku,@name,@brand,@short,@desc,@price,@orig,@image,@collection_id,@color,@status,@best,@sort,
             @lens_type,@material,@water_content,@diameter,@base_curve,@duration,@powers,@change,@created,@updated)`,
        )
        .run({
          slug: p.slug, sku: p.sku, name: p.name, brand: p.brand, short: p.short, desc: p.desc, price: p.price, orig: p.orig ?? null,
          image: p.image, collection_id: colId[p.collection], color: p.color, status: p.status ?? 'Active', best: p.best ? 1 : 0, sort: p.sort,
          ...SPEC, change: p.change ?? '', created: p.created, updated: p.updated ?? p.created,
        })
    ).lastInsertRowid;
    const extra = p.extra ?? [];
    for (let i = 0; i < extra.length; i++) await db.prepare('INSERT INTO product_images (product_id, url, sort) VALUES (?,?,?)').run(pid, extra[i], i);
    for (const [shade, sku, stock, available] of p.variants) {
      await db.prepare('INSERT INTO variants (product_id, shade_id, sku, stock, available) VALUES (?,?,?,?,?)').run(pid, shadeId[shade], sku, stock, available === false ? 0 : 1);
    }
  }
});

const added: Real[] = [];
await db.transaction(async (db) => {
  let sort = ((await db.prepare('SELECT COALESCE(MAX(sort),0) m FROM products').get<{ m: number }>()) as { m: number }).m;
  const has = db.prepare('SELECT 1 FROM products WHERE slug = ?');
  for (const p of realProducts) {
    if (await has.get(p.slug)) continue;
    added.push(p);
    const UL = p.dir;
    // Shade names are unique across brands; "Breeze Gray" exists in two brands, so the later one gets "(Brand)".
    const shadeTaken = db.prepare('SELECT 1 FROM shades WHERE name = ?');
    const shadeIds: number[] = [];
    for (const c of p.colors)
      shadeIds.push(
        (
          await db
            .prepare('INSERT INTO shades (name, description, image, active) VALUES (?,?,?,1)')
            .run((await shadeTaken.get(c.shade)) ? `${c.shade} (${p.brand})` : c.shade, '', `${UL}/${c.file}.jpg`)
        ).lastInsertRowid,
      );
    const bits = [p.diameter && `Dia ${p.diameter.replace(/\s*mm$/i, '')}`, p.vision, p.effect].filter(Boolean).join(' · ');
    const pid = (
      await db
        .prepare(
          `INSERT INTO products (slug, sku, name, brand, short_desc, description, price, image, color, status, best_seller, sort,
             diameter, vision, effect, duration, last_change)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'Product created')`,
        )
        .run(p.slug, p.sku, p.name, p.brand, p.desc ? "What's in the box: " + p.desc.split('\n').join(', ') : p.about ?? bits, p.desc ?? p.about ?? bits, p.price, `${UL}/${p.colors[0].file}.jpg`, p.color, p.draft ? 'Draft' : 'Active', p.best ? 1 : 0, ++sort, p.diameter, p.vision, p.effect, p.duration)
    ).lastInsertRowid;
    for (let i = 0; i < p.colors.length; i++) {
      const c = p.colors[i];
      // Second photo only when the file exists (some lenses have a single photo).
      if (fs.existsSync(path.join(process.cwd(), 'public', UL, `${c.file}-2.jpg`)))
        await db.prepare('INSERT INTO product_images (product_id, url, sort) VALUES (?,?,?)').run(pid, `${UL}/${c.file}-2.jpg`, i);
      await db.prepare('INSERT INTO variants (product_id, shade_id, sku, stock, available) VALUES (?,?,?,?,1)').run(pid, shadeIds[i], c.sku, c.stock);
    }
  }
});

/* ------------------------------------------------------------------ admin */
const email = (process.env.ADMIN_EMAIL || 'admin@lensesshama.eg').toLowerCase();
const generated = !process.env.ADMIN_PASSWORD;
const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url');
const byBrand = (list: Real[]) =>
  [...new Set(list.map((p) => p.brand))].map((b) => `${list.filter((p) => p.brand === b).length} ${b}`).join(', ') || 'nothing new';
if (!fresh) {
  console.log(`\n✔ Added ${added.length} new lens${added.length === 1 ? '' : 'es'}: ${byBrand(added)}`);
  console.log('  (existing products, orders and admins were left untouched)\n');
  process.exit(0);
}
await db.prepare('INSERT INTO admins (email, name, password_hash) VALUES (?,?,?)').run(email, 'Shama Shabana', bcrypt.hashSync(password, 12));

console.log('\n✔ Lenses Shama database seeded');
console.log(`   ${byBrand(added)} lenses${demo ? ` + ${products.length} demo products` : ""}`);
console.log('\n  Admin login  →  /admin/login');
console.log(`  Email:    ${email}`);
console.log(`  Password: ${password}${generated ? '   (generated — save it, or run: npm run admin:password -- <email> <new-password>)' : ''}\n`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
