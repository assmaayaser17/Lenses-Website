'use client';

import Link from 'next/link';
import { DurationBadge } from './DurationBadge';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { ACCESSORIES, fmtEGP, isLensBrand } from '@/lib/config';
import { slugify } from '@/lib/slug';
import type { ProductDetail } from '@/lib/queries';
import { useRouter } from 'next/navigation';
import { useCart } from './CartProvider';

export function ProductPurchase({ product, initialVariantId }: { product: ProductDetail; initialVariantId?: number }) {
  const productOut = product.status !== 'Active';
  const isAccessory = product.brand === ACCESSORIES;
  const isLens = isLensBrand(product.brand);
  const boxContents = isAccessory ? product.description.split('\n').map((l) => l.replace(/^[*•\-\s]+/, '').trim()).filter(Boolean) : [];
  const firstSellable = product.variants.findIndex((v) => v.available);
  const wanted = initialVariantId ? product.variants.findIndex((v) => v.id === initialVariantId) : -1;
  const [idx, setIdx] = useState(wanted >= 0 ? wanted : Math.max(0, firstSellable));
  const [qty, setQty] = useState(1);
  const [mainImg, setMainImg] = useState<string | null>(null);
  const { addItem } = useCart();
  const router = useRouter();

  const variant = product.variants[idx];
  const canBuy = !!variant && variant.available && !productOut;
  const maxQty = variant ? Math.max(1, variant.stock) : 1;
  const add = (silent = false) =>
    variant &&
    addItem(
      { variantId: variant.id, productId: product.id, slug: product.slug, name: product.name, brand: product.brand, shade: variant.shadeName, price: product.price, img: variant.image || product.image },
      qty,
      { silent },
    );

  const gallery = [
    ...product.variants.map((v) => ({ src: v.image, alt: `${v.shadeName} eye view` })),
    ...product.images.map((i, n) => ({ src: i.url, alt: `${product.name} image ${n + 1}` })),
  ]
    .filter((g, i, a) => g.src && a.findIndex((x) => x.src === g.src) === i)
    .slice(0, 4);
  const shown = mainImg ?? variant?.image ?? product.image;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start pb-12 border-b border-outline-variant">
      {/* Gallery */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        <div className="aspect-[4/5] w-full overflow-hidden border border-outline-variant bg-surface-container-low">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shown} alt={isLens ? `${product.name} contact lens on eye` : product.name} className="w-full h-full object-cover" />
        </div>
        <div className="grid grid-cols-4 gap-3">
          {gallery.map((g) => (
            <button
              key={g.src}
              type="button"
              onClick={() => setMainImg(g.src)}
              className={`aspect-square border overflow-hidden bg-surface-container-low ${
                shown === g.src ? 'border-primary' : 'border-outline-variant hover:border-primary'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.src} alt={g.alt} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      {/* Info */}
      <div className="lg:col-span-6 flex flex-col gap-6">
        <div className="flex flex-col gap-2 border-b border-outline-variant pb-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-label-lg uppercase tracking-wider text-primary">
              {product.brand ? <Link href={`/brand/${slugify(product.brand)}`} className="hover:underline">{product.brand}</Link> : null}
              {product.collectionName ? ` • ${product.collectionName}` : ''}
            </p>
            <span className={`inline-flex items-center gap-1.5 text-body-sm ${canBuy ? 'text-success' : 'text-error'}`}>
              <span className={`w-2 h-2 rounded-full ${canBuy ? 'bg-success' : 'bg-error'}`} />
              <span>{canBuy ? 'In Stock' : productOut ? 'Out of Stock' : 'Sold Out'}</span>
            </span>
          </div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">{product.name}</h1>
          <div className="flex items-baseline gap-3 pt-1">
            <span className="text-headline-sm text-on-surface tabular-nums">{fmtEGP(product.price)}</span>
            {product.origPrice && <span className="text-body-md text-on-surface-variant line-through tabular-nums">{fmtEGP(product.origPrice)}</span>}
          </div>
          {product.duration && <DurationBadge duration={product.duration} size="lg" className="mt-2 self-start" />}
          {!isAccessory && <p className="text-body-md text-on-surface-variant pt-2 max-w-prose">{product.description}</p>}
        </div>

        {/* Shade selection */}
        {isAccessory && (
          <div className="flex flex-col gap-3">
            <h2 className="text-label-lg uppercase tracking-wider text-on-surface">What&apos;s in the Box</h2>
            <ul className="flex flex-col gap-2 border border-outline-variant bg-surface-container-lowest p-4 rounded-sm">
              {boxContents.map((c) => (
                <li key={c} className="flex items-center gap-2.5 text-body-md text-on-surface">
                  <Icon name="check_circle" className="text-body-lg text-primary" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        )}

        {!isAccessory && product.variants.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-label-lg uppercase tracking-wider text-on-surface">
                Selected Shade: <strong className="text-primary font-normal">{variant?.shadeName}</strong>
              </span>
              {isLens && <span className="text-body-sm text-on-surface-variant">Tap shade to preview on eye</span>}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {product.variants.map((v, i) => {
                const active = i === idx;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setIdx(i);
                      setMainImg(null);
                      setQty(1);
                    }}
                    className={`text-left border p-2 rounded-sm transition-colors ${
                      active ? 'border-primary bg-surface-container-low' : 'border-outline-variant bg-surface-container-lowest hover:border-primary'
                    }`}
                  >
                    <div className="aspect-square overflow-hidden mb-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={v.image} alt={isLens ? `${v.shadeName} eye preview` : v.shadeName} className="w-full h-full object-cover" />
                    </div>
                    <span className={`block text-body-sm ${active ? 'text-primary' : 'text-on-surface'}`}>{v.shadeName}</span>
                    <span className="block text-body-sm text-on-surface-variant">{v.available && !productOut ? 'In Stock' : 'Sold Out'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quantity & actions */}
        <div className="flex flex-col gap-4 pt-2">
          <div className="flex items-center gap-4">
            <span className="text-label-lg uppercase tracking-wider text-on-surface">Quantity</span>
            <div className="inline-flex items-center border border-outline-variant bg-surface-container-lowest rounded-sm">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-10 h-10 flex items-center justify-center text-on-surface hover:bg-surface-container-low">
                −
              </button>
              <span className="w-10 text-center text-body-md tabular-nums">{qty}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} className="w-10 h-10 flex items-center justify-center text-on-surface hover:bg-surface-container-low">
                +
              </button>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={!canBuy}
              onClick={() => add()}
              className="flex-1 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-label-lg uppercase tracking-wider bg-primary text-on-primary rounded-sm border border-primary hover:bg-charcoal hover:border-charcoal transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-primary disabled:hover:border-primary"
            >
              <Icon name="shopping_bag" className="text-body-lg" />
              <span>{canBuy ? 'Add to Bag' : 'Sold Out'}</span>
            </button>
            {canBuy && (
              <button
                type="button"
                onClick={() => {
                  add(true);
                  router.push('/cart');
                }}
                className="flex-1 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-label-lg uppercase tracking-wider bg-surface text-on-surface rounded-sm border border-charcoal hover:bg-charcoal hover:text-on-primary transition-colors"
              >
                <Icon name="chat" className="text-body-lg" />
                <span>Order Now on WhatsApp</span>
              </button>
            )}
          </div>

          <div className="bg-surface-container-low border border-outline-variant p-4 rounded-sm flex flex-col gap-2 text-body-sm text-on-surface-variant">
            <p className="flex items-center gap-2">
              <Icon name="local_shipping" className="text-body-lg text-primary" /> Delivery all over Egypt: Cairo &amp; Giza 100 EGP · Alexandria 110 · Delta &amp; Canal 120 · Upper Egypt &amp; Red Sea 130.
            </p>
            <p className="flex items-center gap-2">
              <Icon name="schedule" className="text-body-lg text-primary" /> Delivery time: Cairo &amp; Giza 2–3 business days · Other governorates 3–5 business days.
            </p>
            <p className="flex items-center gap-2">
              <Icon name="chat" className="text-body-lg text-primary" /> Add as many shades as you like — your whole bag is sent to us on WhatsApp in one message.
            </p>
          </div>
        </div>

        {/* Specs */}
        {isLens && (
        <div className="border-t border-outline-variant pt-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-headline text-headline-sm text-on-surface">Lens Specifications</h2>
            {[product.material, product.waterContent, product.diameter, product.baseCurve, product.duration].some((s) => s.includes('(Sample)')) && (
              <span className="text-body-sm text-on-surface-variant">Sample placeholder specs</span>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-y-3 gap-x-6 text-body-md border border-outline-variant bg-surface-container-lowest p-4 rounded-sm">
            {[
              ['Lens Type', product.lensType],
              ['Material', product.material],
              ['Water Content', product.waterContent],
              ['Diameter', product.diameter],
              ['Vision', product.vision],
              ['Effect', product.effect],
              ['Base Curve', product.baseCurve],
              ['Replacement Period', product.duration],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="text-body-sm text-on-surface-variant">{k}</dt>
                  <dd className="text-on-surface tabular-nums">{v}</dd>
                </div>
              ))}
            {product.powers && (
              <div className="col-span-2">
                <dt className="text-body-sm text-on-surface-variant">Prescription Powers</dt>
                <dd className="text-on-surface">{product.powers}</dd>
              </div>
            )}
          </dl>
        </div>
        )}
      </div>
    </div>
  );
}
