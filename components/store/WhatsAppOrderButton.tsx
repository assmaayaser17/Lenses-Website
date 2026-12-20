'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { productMessage, whatsappLink } from '@/lib/whatsapp';

type Item = { slug: string; name: string; brand: string; shade?: string; price: number };

/** Orders an item by opening the brand owner's WhatsApp with the lens, quantity and price already written.
 *  Replaces the old add-to-cart: there is no cart or online payment. */
export function WhatsAppOrderButton({
  item,
  qty = 1,
  disabled = false,
  size = 'lg',
}: {
  item: Item;
  qty?: number;
  disabled?: boolean;
  size?: 'lg' | 'sm';
}) {
  const [noNumber, setNoNumber] = useState(false);

  const order = () => {
    const link = whatsappLink(productMessage({ ...item, qty, url: `${window.location.origin}/product/${item.slug}` }));
    if (!link) return setNoNumber(true);
    // Opened straight from the click so browsers don't block it; on phones this opens the WhatsApp app.
    window.open(link, '_blank', 'noopener');
  };

  const cls =
    size === 'lg'
      ? 'w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-label-lg'
      : 'w-full inline-flex items-center justify-center gap-2 py-2.5 text-label-md';
  return (
    <div className="flex flex-col gap-2 w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={order}
        className={`${cls} uppercase tracking-wider bg-primary text-on-primary rounded-sm border border-primary hover:bg-charcoal hover:border-charcoal transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-primary disabled:hover:border-primary`}
      >
        <Icon name="chat" className={size === 'lg' ? 'text-body-lg' : 'text-body-md'} />
        <span>{disabled ? 'Sold Out' : 'Order on WhatsApp'}</span>
      </button>
      {noNumber && (
        <p role="status" className="text-body-sm text-on-surface-variant text-center">
          WhatsApp ordering opens very soon — please check back shortly.
        </p>
      )}
    </div>
  );
}
