import { fmtEGP, SITE } from './config';

/** Digits only, country code first (wa.me format). Empty until the shop's number is added in lib/config.ts. */
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || SITE.whatsapp).replace(/\D/g, '');

export function whatsappLink(text: string): string | null {
  return WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}` : null;
}

type Line = { name: string; brand: string; shade: string; qty: number; price: number };
type Customer = { name: string; phone: string; city: string; district: string; address: string };
type Totals = { number: string; subtotal: number; shipping: number; total: number };

/** The ready-made message the customer sends us: order number, every item, totals and delivery details. */
export function orderMessage(order: Totals, lines: Line[], c: Customer): string {
  const items = lines.map((l) => {
    const what = l.shade && l.shade !== l.name ? `${l.name} – ${l.shade}` : l.name;
    return `• ${what}${l.brand ? ` (${l.brand})` : ''} × ${l.qty} = ${fmtEGP(l.price * l.qty)}`;
  });
  return [
    `Hello ${SITE.name}! I'd like to place an order 🛍️`,
    `Order: ${order.number}`,
    '',
    ...items,
    '',
    `Subtotal: ${fmtEGP(order.subtotal)}`,
    `Delivery: ${order.shipping === 0 ? 'Free' : fmtEGP(order.shipping)}`,
    `Total: ${fmtEGP(order.total)}`,
    '',
    `Name: ${c.name}`,
    `Phone: ${c.phone}`,
    `City: ${c.city} – ${c.district}`,
    `Address: ${c.address}`,
  ].join('\n');
}

/** Message for ordering one item straight from its page or card. */
export function productMessage(p: { name: string; brand: string; shade?: string; qty: number; price: number; url: string }): string {
  const what = p.shade && p.shade !== p.name ? `${p.name} – ${p.shade}` : p.name;
  return [
    `Hello ${SITE.name}! I'd like to order 🛍️`,
    '',
    `• ${what}${p.brand ? ` (${p.brand})` : ''} × ${p.qty} = ${fmtEGP(p.price * p.qty)}`,
    '',
    p.url,
  ].join('\n');
}
