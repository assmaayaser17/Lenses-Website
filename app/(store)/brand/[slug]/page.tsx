import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CompactFooter } from '@/components/store/Footer';
import { BackLink } from '@/components/store/NavHistory';
import { DurationBadge } from '@/components/store/DurationBadge';
import { fmtEGP, isLensBrand } from '@/lib/config';
import { getBrandCatalog } from '@/lib/queries';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const b = await getBrandCatalog(slug);
  return { title: b ? `${b.name} — Lenses Shama` : 'Brand not found' };
}

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = await getBrandCatalog(slug);
  if (!brand) notFound();
  const colors = brand.products.reduce((n, p) => n + p.variants.length, 0);
  const prices = [...new Set(brand.products.map((p) => p.price))];
  const isLens = isLensBrand(brand.name);
  const duration = [...new Set(brand.products.map((p) => p.duration).filter(Boolean))];

  return (
    <>
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-8 py-10 md:py-14 flex flex-col gap-10">
        <header className="flex flex-col gap-2 border-b border-outline-variant pb-8">
          <div className="mb-2">
            <BackLink fallback={isLens ? '/brands' : '/shop'} />
          </div>
          <nav className="text-body-sm text-on-surface-variant flex items-center gap-2">
            {isLens ? <Link href="/brands" className="hover:text-primary">Brands</Link> : <Link href="/shop" className="hover:text-primary">Shop All</Link>}
            <span>/</span>
            <span className="text-on-surface">{brand.name}</span>
          </nav>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">{brand.name}</h1>
          <p className="text-body-lg text-on-surface-variant">
            {!isLens
              ? `${brand.products.length} item${brand.products.length === 1 ? '' : 's'}`
              : `${brand.products.length} lens${brand.products.length === 1 ? '' : 'es'} • ${colors} color${colors === 1 ? '' : 's'}`}
            {prices.length === 1 ? ` • ${fmtEGP(prices[0])}` : ` • from ${fmtEGP(Math.min(...prices))}`}
            {duration.length ? ` • ${duration.join(' & ')}` : ''}
          </p>
          {brand.description && <p className="text-body-md text-charcoal max-w-prose pt-1">{brand.description}</p>}
        </header>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {brand.products.flatMap((p) =>
            p.variants.map((v) => {
              const out = !v.available || v.stock <= 0 || p.status !== 'Active';
              const name = p.variants.length === 1 ? p.name : v.shadeName;
              const tags = [p.diameter && `Dia ${p.diameter.replace(/\s*mm$/i, '')}`, p.vision, p.effect].filter(Boolean) as string[];
              return (
                <Link
                  key={v.id}
                  id={p.slug}
                  href={`/product/${p.slug}?shade=${v.id}`}
                  className="group bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-sm overflow-hidden flex flex-col transition-colors scroll-mt-28"
                >
                  <div className="aspect-[4/5] bg-surface-container-low overflow-hidden relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={v.image || p.image} alt={isLens ? `${name} contact lens` : name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-image-hover" />
                    {out && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-sm bg-charcoal text-on-primary text-label-md uppercase tracking-wider">Sold Out</span>
                    )}
                    <DurationBadge duration={p.duration} className="absolute top-3 right-3" />
                  </div>
                  <div className="p-4 flex flex-col gap-2 flex-1">
                    <h2 className="font-headline text-headline-sm text-on-surface group-hover:text-primary">{name}</h2>
                    <span className="text-body-md tabular-nums text-on-surface">{fmtEGP(p.price)}</span>
                    {tags.length > 0 && (
                      <ul className="flex flex-wrap gap-1.5 mt-auto pt-1">
                        {tags.map((t) => (
                          <li key={t} className="px-2 py-0.5 bg-surface-container border border-outline rounded-sm text-label-md text-on-primary-container">
                            {t}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </Link>
              );
            }),
          )}
        </div>
      </main>
      <CompactFooter />
    </>
  );
}
