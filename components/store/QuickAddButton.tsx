'use client';

import { WhatsAppOrderButton } from './WhatsAppOrderButton';

/** Card button: orders the lens on WhatsApp in one tap (there is no cart). */
export function QuickAddButton({ item }: { item: { slug: string; name: string; brand: string; shade?: string; price: number } }) {
  return <WhatsAppOrderButton item={item} size="sm" />;
}
