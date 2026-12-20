import type { Metadata } from 'next';
import Link from 'next/link';
import { CompactFooter } from '@/components/store/Footer';
import { fmtEGP } from '@/lib/config';
import { listBrandSummaries } from '@/lib/queries';

export const metadata: Metadata = { title: 'Shop by Brand — Lenses Shama' };

export default async function BrandsPage() {
  const brands = await listBrandSummaries();
  return (
    <>
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-8 py-10 md:py-14">
        <header className="mb-8 md:mb-12">
          <p className="text-label-lg uppercase tracking-widest text-primary mb-2">Brands</p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Shop by Brand</h1>
          <p className="text-body-lg text-on-surface-variant mt-2 max-w-2xl">Pick a brand to see every lens it offers, with all of its colors.</p>
        </header>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {brands.map((b) => (
            <Link
              key={b.slug}
              href={`/brand/${b.slug}`}
              className="group bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-sm overflow-hidden flex flex-col transition-colors"
            >
              <div className="aspect-[4/3] bg-surface-container-low overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.image} alt={b.name} className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-image-hover" />
              </div>
              <div className="p-5 flex flex-col gap-1">
                <h2 className="font-headline text-headline-sm text-on-surface group-hover:text-primary">{b.name}</h2>
                <p className="text-body-md text-on-surface-variant">
                  {b.lensCount} lens{b.lensCount === 1 ? '' : 'es'} • {b.colorCount} color{b.colorCount === 1 ? '' : 's'} • from {fmtEGP(b.minPrice)}
                </p>
                <span className="text-label-md uppercase tracking-wider text-primary pt-2">View all colors</span>
              </div>
            </Link>
          ))}
          {brands.length === 0 && <p className="text-body-lg text-on-surface-variant">No brands yet.</p>}
        </div>
      </main>
      <CompactFooter />
    </>
  );
}
