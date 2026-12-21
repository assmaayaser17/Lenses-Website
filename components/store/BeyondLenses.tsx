import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { fmtEGP } from '@/lib/config';
import { isPurchasable } from '@/lib/product-utils';
import type { ProductCard } from '@/lib/queries';
import { QuickAddButton } from './QuickAddButton';

type Category = { key: string; eyebrow: string; title: string; text: string; href: string; cta: string; products: ProductCard[] };

/** Home page section that makes the non-lens shop visible: makeup and lens cases, each as a panel with its products. */
export function BeyondLenses({ makeup, accessories }: { makeup: ProductCard[]; accessories: ProductCard[] }) {
  const cats: Category[] = [
    {
      key: 'makeup',
      eyebrow: 'New In',
      title: 'Makeup',
      text: 'Volume mascara, matte blusher and a glowing highlighter, picked by Shama to finish your look.',
      href: '/brand/makeup',
      cta: 'Shop Makeup',
      products: makeup,
    },
    {
      key: 'cases',
      eyebrow: 'Lens Care',
      title: 'Lens Cases',
      text: 'Cute, travel-ready cases that keep your lenses clean and safe wherever you go.',
      href: '/brand/accessories',
      cta: 'Shop Lens Cases',
      products: accessories,
    },
  ].filter((c) => c.products.length > 0);
  if (cats.length === 0) return null;

  return (
    <section id="beyond-lenses" className="border-t border-outline-variant bg-surface-container py-12 md:py-16 scroll-mt-24">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-label-md uppercase tracking-widest text-primary mb-2">Beyond Lenses</p>
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-3">Complete Your Look</h2>
          <p className="text-body-md text-charcoal">Everything you need around your lenses — add them to the same bag and they arrive together.</p>
        </div>

        <div className={`grid grid-cols-1 ${cats.length > 1 ? 'lg:grid-cols-2' : ''} gap-6`}>
          {cats.map((c) => {
            const from = Math.min(...c.products.map((p) => p.price));
            return (
              <article key={c.key} className="bg-surface-container-lowest border border-outline-variant rounded-sm flex flex-col">
                {/* Product photos, white-background shots side by side */}
                <Link
                  href={c.href}
                  aria-label={c.cta}
                  className={`group grid ${c.products.length >= 3 ? 'grid-cols-3' : c.products.length === 2 ? 'grid-cols-2' : 'grid-cols-1'} gap-px bg-outline-variant border-b border-outline-variant overflow-hidden`}
                >
                  {c.products.slice(0, 3).map((p) => (
                    <div key={p.id} className="h-48 md:h-56 w-full bg-white overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.image} alt={p.name} className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-image-hover" />
                    </div>
                  ))}
                </Link>

                <div className="p-6 md:p-7 flex flex-col gap-5 flex-1">
                  <div className="flex flex-col gap-2">
                    <p className="text-label-md uppercase tracking-widest text-primary">
                      {c.eyebrow} • {c.products.length} item{c.products.length === 1 ? '' : 's'} • from {fmtEGP(from)}
                    </p>
                    <h3 className="font-headline text-headline-md text-on-surface">{c.title}</h3>
                    <p className="text-body-md text-on-surface-variant max-w-prose">{c.text}</p>
                  </div>

                  <ul className="flex flex-col divide-y divide-outline-variant border-y border-outline-variant">
                    {c.products.map((p) => (
                      <li key={p.id} className="flex items-center gap-4 py-3">
                        <Link href={`/product/${p.slug}`} className="w-14 h-14 shrink-0 bg-white border border-outline-variant rounded-sm overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.image} alt={p.name} className="w-full h-full object-contain p-1" />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <Link href={`/product/${p.slug}`} className="block text-title-md text-on-surface hover:text-primary truncate">
                            {p.name}
                          </Link>
                          <p className="text-body-sm text-on-surface-variant tabular-nums">
                            {fmtEGP(p.price)}
                            {p.origPrice ? <span className="line-through ml-2">{fmtEGP(p.origPrice)}</span> : null}
                          </p>
                        </div>
                        {isPurchasable(p) && p.firstVariantId ? (
                          <QuickAddButton
                            compact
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
                          <span className="text-label-sm uppercase text-on-surface-variant">Sold Out</span>
                        )}
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={c.href}
                    className="mt-auto self-start inline-flex items-center gap-2 text-label-lg uppercase tracking-wider text-primary border-b border-primary pb-1 hover:text-charcoal hover:border-charcoal transition-colors"
                  >
                    <span>{c.cta}</span>
                    <Icon name="arrow_forward" className="text-body-lg" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
