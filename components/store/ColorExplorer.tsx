'use client';

import Link from 'next/link';
import { useState } from 'react';
import { COLOR_META, type ColorFamily } from '@/lib/config';
import { colorStats } from '@/lib/colors';
import type { ProductCard as Product } from '@/lib/queries';
import { replaceQuery } from './NavHistory';
import { ProductCard } from './ProductCard';

export function ColorExplorer({ products, initial }: { products: Product[]; initial: ColorFamily }) {
  const [color, setColorState] = useState<ColorFamily>(initial);
  // Keep the chosen color in the address bar so Back from a product returns to it.
  const setColor = (c: ColorFamily) => {
    setColorState(c);
    replaceQuery(`color=${c}`);
  };
  const meta = COLOR_META[color];
  // Only colors we actually stock, each with its real count and a real lens photo.
  const families = colorStats(products);
  const banner = families.find((f) => f.name === color)?.image ?? '';
  const list = products.filter((p) => p.color === color);

  return (
    <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-8 py-8 md:py-12">
      {/* Editorial Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-outline-variant pb-10 mb-10">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <p className="text-label-md uppercase tracking-widest text-primary">Shade Directory</p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">{meta.title}</h1>
          <p className="text-body-lg text-on-surface-variant max-w-xl">{meta.desc}</p>
        </div>
        <div className="lg:col-span-5">
          <div className="aspect-[16/9] overflow-hidden border border-outline-variant bg-surface-container-low">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {banner && <img src={banner} alt={`${color} colored contact lens on eye`} className="w-full h-full object-cover object-[50%_30%]" />}
          </div>
        </div>
      </div>

      {/* Visual Eye Selector Bar */}
      <div className="mb-10">
        <p className="text-label-md uppercase tracking-wider text-on-surface-variant mb-4">Select a Shade Family</p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 md:gap-4">
          {families.map(({ name: c, count, image }) => {
            const active = c === color;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={active}
                onClick={() => setColor(c)}
                className={`text-left border p-2 rounded-sm transition-colors ${
                  active ? 'border-primary bg-surface-container-low' : 'border-outline-variant bg-surface-container-lowest hover:border-primary'
                }`}
              >
                <div className="aspect-square overflow-hidden mb-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image} alt={`${c} lens on eye`} className="w-full h-full object-cover" />
                </div>
                <span className={`text-label-lg block ${active ? 'text-primary' : 'text-on-surface'}`}>{c}</span>
                <span className="text-body-sm text-on-surface-variant tabular-nums">{count} lens{count === 1 ? '' : 'es'}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtered Results */}
      <div className="flex items-center justify-between mb-6">
        <p className="text-body-md text-on-surface-variant tabular-nums">
          {list.length} lens{list.length === 1 ? '' : 'es'} in {color}
        </p>
        <Link href="/shop" className="text-label-md uppercase tracking-wider text-primary hover:text-charcoal">
          View All {products.length} Lenses
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="border border-outline-variant bg-surface-container-lowest p-10 text-center rounded-sm">
          <p className="font-headline text-headline-sm text-on-surface">New {color} shades are coming soon</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 items-stretch">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} action="explore" />
          ))}
        </div>
      )}
    </main>
  );
}
