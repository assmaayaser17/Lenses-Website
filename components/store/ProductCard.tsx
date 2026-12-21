import Link from 'next/link';
import { fmtEGP, isLensBrand } from '@/lib/config';
import { isPurchasable } from '@/lib/product-utils';
import type { ProductCard as Product } from '@/lib/queries';
import { DurationBadge } from './DurationBadge';
import { QuickAddButton } from './QuickAddButton';

type Props = {
  product: Product;
  /** quick-add = home best sellers · view = shop all · explore = shop by color */
  action: 'quick-add' | 'view' | 'explore';
  showShadeCount?: boolean;
};

export function ProductCard({ product: p, action, showShadeCount = false }: Props) {
  const soldOut = !isPurchasable(p);
  const href = `/product/${p.slug}`;
  return (
    <article className="bg-surface-container-lowest border border-outline-variant hover:border-outline rounded-sm flex flex-col justify-between transition-colors duration-state-change">
      <div>
        <Link href={href} className="block aspect-[4/5] bg-surface-container-low overflow-hidden relative group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={p.image}
            alt={isLensBrand(p.brand) ? `${p.name} ${p.color} contact lens` : p.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-image-hover"
          />
          {(soldOut || p.bestSeller) && (
            <span
              className={`absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-sm border text-label-md uppercase tracking-wider ${
                soldOut ? 'bg-charcoal text-on-primary border-charcoal' : 'bg-surface-container text-on-primary-container border-outline'
              }`}
            >
              {soldOut ? 'Sold Out' : 'Best Seller'}
            </span>
          )}
          <DurationBadge duration={p.duration} className="absolute top-3 right-3" />
        </Link>
        <div className="p-4 flex flex-col gap-1">
          <p className="text-label-md uppercase text-on-surface-variant">
            {[p.brand, p.color].filter(Boolean).join(" • ")}
          </p>
          <Link href={href}>
            <h3 className="font-headline text-headline-sm text-on-surface hover:text-primary">{p.name}</h3>
          </Link>
          <div className="flex items-center gap-2 pt-1">
            <span className="text-body-md text-on-surface tabular-nums">{fmtEGP(p.price)}</span>
            {p.origPrice && <span className="text-body-sm text-on-surface-variant line-through tabular-nums">{fmtEGP(p.origPrice)}</span>}
          </div>
          {showShadeCount && p.totalShades > 1 && (
            <p className="text-body-sm text-on-surface-variant pt-1">
              {p.sellableShades} shade{p.sellableShades === 1 ? '' : 's'} available
            </p>
          )}
        </div>
      </div>
      <footer className="px-4 pb-4 pt-2 flex gap-2">
        {action === 'quick-add' && !soldOut && p.firstVariantId ? (
          <QuickAddButton
            item={{
              variantId: p.firstVariantId,
              productId: p.id,
              slug: p.slug,
              name: p.name,
              brand: p.brand,
              shade: p.firstShade ?? '',
              price: p.price,
              img: p.firstShadeImage || p.image,
            }}
          />
        ) : (
          <Link
            href={href}
            className="block text-center w-full py-2.5 bg-surface text-on-surface border border-charcoal hover:bg-primary hover:text-on-primary hover:border-primary rounded-sm transition-colors text-label-md uppercase tracking-wider"
          >
            {action === 'explore' ? 'Explore Shades' : 'View Details'}
          </Link>
        )}
      </footer>
    </article>
  );
}
