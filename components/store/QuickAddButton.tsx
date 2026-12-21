'use client';

import { Icon } from '@/components/ui/Icon';
import { useCart, type CartItem } from './CartProvider';

/** Puts a product's first available shade in the bag. `compact` is the small round "+" used in tight product rows. */
export function QuickAddButton({ item, compact = false }: { item: Omit<CartItem, 'qty'>; compact?: boolean }) {
  const { addItem } = useCart();
  if (compact)
    return (
      <button
        type="button"
        onClick={() => addItem(item)}
        aria-label={`Add ${item.name} to bag`}
        className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-full border border-charcoal text-on-surface hover:bg-charcoal hover:text-on-primary transition-colors"
      >
        <Icon name="add" className="text-body-lg" />
      </button>
    );
  return (
    <button
      type="button"
      onClick={() => addItem(item)}
      className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-label-md uppercase tracking-wider bg-primary text-on-primary rounded-sm border border-primary hover:bg-charcoal hover:border-charcoal transition-colors"
    >
      Add to Bag
    </button>
  );
}
