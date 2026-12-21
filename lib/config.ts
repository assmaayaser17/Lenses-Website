export const SITE = {
  name: 'Lenses Shama',
  handle: '@lenses_shama',
  email: 'hello@lensesshama.eg',
  phone: '+20 100 555 0192',
  /** WhatsApp number that receives orders, with country code (01027045579 → 201027045579). */
  whatsapp: '201027045579',
  instagram: 'https://www.instagram.com/lenses_shama',
};

/** Social accounts: the store's Instagram, plus Shama Shabana's own Instagram and TikTok. */
export const SOCIAL = {
  store: [{ network: 'instagram', handle: '@lenses_shama', href: 'https://www.instagram.com/lenses_shama' }],
  founder: [
    { network: 'instagram', handle: '@sh_shabana', href: 'https://www.instagram.com/sh_shabana' },
    { network: 'tiktok', handle: '@sh_shabana', href: 'https://www.tiktok.com/@sh_shabana' },
  ],
} as const;
export type SocialLink = (typeof SOCIAL)['store' | 'founder'][number];

/** Brand name used for non-lens items (cases, tools). Kept out of the Brands page and color pages. */
export const ACCESSORIES = 'Accessories';
/** Brand name used for the makeup section (mascara, blusher…). Like accessories: not a lens brand. */
export const MAKEUP = 'Makeup';
/** False for the non-lens sections (accessories, makeup), which stay off the Brands page and color pages. */
export const isLensBrand = (brand: string) => brand !== ACCESSORIES && brand !== MAKEUP;

/** Delivery fee by region, as set by the brand owner. There is no free-delivery threshold. */
export const SHIPPING_ZONES = [
  { value: 'Cairo & Giza', fee: 100 },
  { value: 'Alexandria', fee: 110 },
  { value: 'Delta & Canal', fee: 120 },
  { value: 'Upper Egypt & Red Sea', fee: 130 },
] as const;
export type ShippingZone = (typeof SHIPPING_ZONES)[number]['value'];
export const ZONE_VALUES = SHIPPING_ZONES.map((z) => z.value) as [ShippingZone, ...ShippingZone[]];
/** Delivery fee for a region; 0 when no region is chosen yet. */
export const calcShipping = (zone: string) => SHIPPING_ZONES.find((z) => z.value === zone)?.fee ?? 0;

export const COLOR_FAMILIES = ['Hazel', 'Gray', 'Green', 'Blue', 'Brown', 'Honey'] as const;
export type ColorFamily = (typeof COLOR_FAMILIES)[number];

export const PRODUCT_STATUSES = ['Active', 'Draft', 'Out of Stock'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
/** Statuses that hold stock: a website order stays Pending (no stock taken) until the owner confirms it on WhatsApp. */
export const STOCK_STATUSES: readonly OrderStatus[] = ['Confirmed', 'Shipped', 'Delivered'];

/** No online payment: every order is sent to us on WhatsApp, where payment and delivery are arranged. */
export const PAYMENT_METHODS = {
  whatsapp: { label: 'WhatsApp', desc: 'Order sent on WhatsApp; payment and delivery arranged in the chat.' },
} as const;
export type PaymentMethod = keyof typeof PAYMENT_METHODS;

export const COLOR_META: Record<ColorFamily, { title: string; desc: string }> = {
  Hazel: { title: 'Hazel Shades', desc: 'Warm, sunlit hazel tones crafted to brighten dark brown eyes with a soft, natural limbal ring.' },
  Gray: { title: 'Gray Shades', desc: 'Cool misty grays and luminous silver tones inspired by our most-requested @lenses_shama looks.' },
  Green: { title: 'Green Shades', desc: 'Earthy olive and emerald greens that add subtle dimension without looking artificial.' },
  Blue: { title: 'Blue Shades', desc: 'Soft sky blues and deep ocean tones for a striking yet refined finish.' },
  Brown: { title: 'Brown Shades', desc: 'Rich chocolate and caramel browns that enhance your natural iris depth.' },
  Honey: { title: 'Honey Shades', desc: 'Golden honey and warm amber shades that catch natural daylight beautifully.' },
};

export const fmtEGP = (n: number) => `${n.toLocaleString('en-US')} EGP`;
