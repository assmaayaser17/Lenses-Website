import { fmtEGP, SITE } from './config';

/** Digits only, country code first (wa.me format). */
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || SITE.whatsapp).replace(/\D/g, '');

export function whatsappLink(text: string): string | null {
  return WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}` : null;
}

type Line = { name: string; brand: string; shade: string; qty: number; price: number };
type Order = { number: string; zone: string; subtotal: number; shipping: number; total: number; lines: Line[] };

/** The ready-made message the customer sends us: order number, every item, delivery and total. */
export function orderMessage(o: Order): string {
  const items = o.lines.map((l) => {
    const what = l.shade && l.shade !== l.name ? `${l.name} – ${l.shade}` : l.name;
    return `• ${what}${l.brand ? ` (${l.brand})` : ''} × ${l.qty} = ${fmtEGP(l.price * l.qty)}`;
  });
  return [
    `Hello ${SITE.name}! I'd like to place an order 🛍️`,
    `Order: ${o.number}`,
    '',
    ...items,
    '',
    `Subtotal: ${fmtEGP(o.subtotal)}`,
    `Delivery (${o.zone}): ${fmtEGP(o.shipping)}`,
    `Total: ${fmtEGP(o.total)}`,
  ].join('\n');
}
