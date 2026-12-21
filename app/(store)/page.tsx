import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { FullFooter } from '@/components/store/Footer';
import { ProductCard } from '@/components/store/ProductCard';
import { ACCESSORIES, fmtEGP, isLensBrand, MAKEUP, SITE, SOCIAL } from '@/lib/config';
import { BeyondLenses } from '@/components/store/BeyondLenses';
import { SocialIconRow } from '@/components/store/SocialIcons';
import { colorStats } from '@/lib/colors';
import { IMG } from '@/lib/images';
import { listActiveCollections, listBestSellers, listStoreProducts, type ProductCard as Card } from '@/lib/queries';

/** One lens from each of several colors, preferring a different brand each time and skipping photos already used above. */
function pickShowcase(lenses: Card[], colors: string[], skip: Set<string>, n: number): Card[] {
  const out: Card[] = [];
  const brands = new Set<string>();
  for (const color of colors) {
    if (out.length >= n) break;
    const pool = lenses.filter((p) => p.color === color && p.image && !skip.has(p.image));
    const pick = pool.find((p) => !brands.has(p.brand)) ?? pool[0];
    if (!pick) continue;
    out.push(pick);
    brands.add(pick.brand);
    skip.add(pick.image);
  }
  return out;
}

export default async function HomePage() {
  const collections = await listActiveCollections();
  const all = await listStoreProducts();
  const bestSellers = await listBestSellers(8);
  const lenses = all.filter((p) => isLensBrand(p.brand));
  const families = colorStats(lenses);
  const byCount = [...families].sort((a, b) => b.count - a.count).map((f) => f.name);
  const used = new Set(families.map((f) => f.image));
  const showcase = pickShowcase(lenses, byCount, used, 4);
  const instagram = pickShowcase(lenses, [...byCount].reverse(), used, 4);
  const countFor = (id: number) => all.filter((p) => p.collectionId === id).length;

  return (
    <>
      <main className="flex-1">
        {/* 1. Editorial Hero */}
        <section className="bg-surface-container border-b border-outline-variant">
          <div className="max-w-[1140px] mx-auto px-6 sm:px-10 lg:px-14 py-6 md:py-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-6 items-center">
              <div className="lg:col-span-7 flex flex-col gap-4 order-2 lg:order-1">
                <Link
                  href="#beyond-lenses"
                  className="self-start inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant hover:border-primary transition-colors"
                >
                  <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary text-label-sm uppercase tracking-wider">New</span>
                  <span className="text-body-sm text-on-surface">Makeup &amp; lens cases are here</span>
                  <Icon name="arrow_forward" className="text-body-md text-primary" />
                </Link>
                <p className="text-label-md uppercase tracking-widest text-primary">DISCOVER YOUR SIGNATURE LOOK</p>
                <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-charcoal text-balance">
                  Your Eyes. Your Beauty. Your Way.
                </h1>
                <p className="text-body-lg text-charcoal text-pretty max-w-prose">
                  Explore beautiful contact lens shades designed to complement your look and express your unique style.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <Link
                    href="/shop"
                    className="inline-flex items-center justify-center px-7 py-3.5 bg-primary text-on-primary rounded-sm border border-primary hover:bg-charcoal hover:border-charcoal transition-colors duration-state-change"
                  >
                    <span className="text-label-lg uppercase tracking-wider">Shop Collection</span>
                  </Link>
                  <Link
                    href="/shop-by-color"
                    className="inline-flex items-center justify-center px-7 py-3.5 bg-surface-container-lowest text-on-surface rounded-sm border border-charcoal hover:bg-surface hover:border-primary transition-colors duration-state-change"
                  >
                    <span className="text-label-lg uppercase tracking-wider">Explore Colors</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 order-1 lg:order-2 flex justify-center lg:justify-start">
                <div className="w-full max-w-sm aspect-[3/4] rounded-t-full overflow-hidden border-4 border-surface-container-lowest bg-surface-container-low">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={IMG.hero}
                    alt="Lenses Shama founder wearing colored contact lenses in a blush pink blazer"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Shop by Color */}
        <section className="border-t border-outline-variant bg-surface-container-lowest py-12 md:py-16">
          <div className="max-w-[1280px] mx-auto px-4 md:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-label-md uppercase tracking-widest text-primary mb-2">Real Eye Previews</p>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Shop by Color</h2>
              </div>
              <Link
                href="/shop-by-color"
                className="inline-flex items-center gap-2 text-label-lg uppercase tracking-wider text-on-surface hover:text-primary transition-colors"
              >
                <span>View All Shades</span>
                <Icon name="arrow_forward" className="text-body-lg" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-6">
              {families.map(({ name: c, count, image }) => (
                <Link key={c} href={`/shop-by-color?color=${c}`} className="group flex flex-col gap-3">
                  <div className="aspect-square overflow-hidden border border-outline-variant group-hover:border-primary transition-colors">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image}
                      alt={`${c} colored contact lens on natural eye`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-image-hover"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-title-md text-on-surface group-hover:text-primary">
                      {c} <span className="text-body-sm text-on-surface-variant tabular-nums">({count})</span>
                    </span>
                    <Icon name="arrow_outward" className="text-body-md text-on-surface-variant group-hover:text-primary" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 2b. Makeup & lens cases */}
        <BeyondLenses makeup={all.filter((p) => p.brand === MAKEUP)} accessories={all.filter((p) => p.brand === ACCESSORIES)} />

        {/* 3. Collections */}
        {collections.length > 0 && (
          <section className="border-t border-outline-variant bg-surface-container py-12 md:py-16">
            <div className="max-w-[1280px] mx-auto px-4 md:px-8">
              <div className="mb-10">
                <p className="text-label-md uppercase tracking-widest text-primary mb-2">Curated Edits</p>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Explore Our Collections</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
                {collections.map((c) => {
                  const n = countFor(c.id);
                  return (
                    <Link
                      key={c.id}
                      href={`/shop?collection=${c.slug}`}
                      className="group bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-sm overflow-hidden flex flex-col justify-between transition-colors duration-state-change"
                    >
                      <div>
                        <div className="aspect-[4/3] overflow-hidden bg-surface-container-low">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={c.image}
                            alt={`${c.name} eye shade`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-image-hover"
                          />
                        </div>
                        <div className="p-5">
                          <p className="text-label-md uppercase text-primary mb-1">
                            {n} Product{n === 1 ? '' : 's'}
                          </p>
                          <h3 className="font-headline text-headline-sm text-on-surface mb-2">{c.name}</h3>
                          <p className="text-body-md text-on-surface-variant">{c.description}</p>
                        </div>
                      </div>
                      <div className="px-5 pb-5 flex items-center justify-between text-on-surface group-hover:text-primary">
                        <span className="text-label-lg uppercase tracking-wider">Explore Collection</span>
                        <Icon name="arrow_forward" className="text-body-lg" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 4. Best Sellers */}
        <section id="best-sellers" className="border-t border-outline-variant bg-surface-container-lowest py-12 md:py-16">
          <div className="max-w-[1280px] mx-auto px-4 md:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-label-md uppercase tracking-widest text-primary mb-2">Most Loved in Egypt</p>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Best Sellers</h2>
              </div>
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 text-label-lg uppercase tracking-wider text-on-surface hover:text-primary transition-colors"
              >
                <span>Shop Full Catalog</span>
                <Icon name="arrow_forward" className="text-body-lg" />
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 items-stretch">
              {bestSellers.map((p) => (
                <ProductCard key={p.id} product={p} action="quick-add" showShadeCount />
              ))}
            </div>
          </div>
        </section>

        {/* 5. Find Your Perfect Shade */}
        <section id="find-your-shade" className="border-t border-outline-variant bg-surface-container py-12 md:py-16">
          <div className="max-w-[1280px] mx-auto px-4 md:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-label-md uppercase tracking-widest text-primary mb-2">Shade Editorial</p>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-3">Find Your Perfect Shade</h2>
              <p className="text-body-md text-charcoal">
                Compare how our signature finishes appear on dark brown eyes in natural daylight—from soft everyday warmth to cool editorial gray.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {showcase.map((s) => (
                <Link
                  key={s.slug}
                  href={`/product/${s.slug}`}
                  className="group border border-outline-variant bg-surface-container-lowest p-3 hover:border-primary transition-colors"
                >
                  <div className="aspect-[4/3] overflow-hidden mb-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.image} alt={`${s.name} lens on eye`} className="w-full h-full object-cover" />
                  </div>
                  <p className="text-label-md uppercase text-primary">{s.color} • {s.brand}</p>
                  <h3 className="font-headline text-headline-sm text-on-surface">{s.name}</h3>
                  <p className="text-body-sm text-on-surface-variant text-balance">{[fmtEGP(s.price), s.duration].filter(Boolean).join(' • ')}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Brand Story */}
        <section id="brand-story" className="border-t border-outline-variant bg-surface-container-lowest py-12 md:py-20">
          <div className="max-w-[1280px] mx-auto px-4 md:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5">
                <div className="aspect-[3/4] max-w-md mx-auto overflow-hidden border border-outline-variant bg-surface-container-low">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={IMG.founder} alt="Shama Shabana, founder of Lenses Shama" className="w-full h-full object-cover object-top" />
                </div>
              </div>
              <div className="lg:col-span-7 bg-surface-container border border-outline-variant p-8 md:p-10 rounded-sm flex flex-col gap-5">
                <p className="text-label-md uppercase tracking-widest text-primary">About Us • Founded by Shama Shabana</p>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-charcoal text-balance">
                  Meet Shama Shabana, the Vision Behind Lenses Shama.
                </h2>
                <p className="text-body-lg text-charcoal text-pretty max-w-prose">
                  Founded by Shama Shabana, Lenses Shama began on Instagram with a simple promise: showing every contact lens shade on real eyes, in honest
                  daylight, without heavy filters. Today, Shama personally curates authentic, comfortable colored lenses for women across Egypt who want
                  effortless elegance.
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-2 text-label-lg uppercase tracking-wider text-primary border-b border-primary pb-1 hover:text-charcoal hover:border-charcoal transition-colors"
                  >
                    <span>Discover Shama&#39;s Curation</span>
                    <Icon name="arrow_forward" className="text-body-lg" />
                  </Link>
                  <div className="flex items-center gap-3">
                    <span className="text-body-sm text-on-surface-variant">Follow Shama</span>
                    <SocialIconRow links={SOCIAL.founder} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Instagram */}
        <section className="border-t border-outline-variant bg-surface-container py-12 md:py-16">
          <div className="max-w-[1280px] mx-auto px-4 md:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-label-md uppercase tracking-widest text-primary mb-2">{SITE.handle}</p>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Seen on Instagram</h2>
              </div>
              <a
                href={SITE.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-surface-container-lowest text-on-surface rounded-sm border border-charcoal hover:bg-surface hover:border-primary transition-colors"
              >
                <span className="text-label-lg uppercase tracking-wider">Follow Us on Instagram</span>
                <Icon name="arrow_outward" className="text-body-lg" />
              </a>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              {instagram.map((i) => (
                <Link key={i.slug} href={`/product/${i.slug}`} className="group aspect-square overflow-hidden border border-outline-variant bg-surface-container-lowest">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.image} alt={`${i.name} look on ${SITE.handle}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-image-hover" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <FullFooter collections={collections} />
    </>
  );
}
