import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CompactFooter } from '@/components/store/Footer';
import { BackLink } from '@/components/store/NavHistory';
import { ProductPurchase } from '@/components/store/ProductPurchase';
import { fmtEGP, MAKEUP } from '@/lib/config';
import { getStoreProductBySlug, listRelated } from '@/lib/queries';
import { slugify } from '@/lib/slug';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getStoreProductBySlug(slug);
  if (!p) return { title: 'Product not found — Lenses Shama' };
  return { title: `${p.name} — Lenses Shama`, description: p.shortDesc || p.description, openGraph: { images: [p.image] } };
}

export default async function ProductPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ shade?: string }> }) {
  const { slug } = await params;
  const { shade } = await searchParams;
  const product = await getStoreProductBySlug(slug);
  if (!product) notFound();
  const related = await listRelated(product, 4);
  const brandHref = product.brand ? `/shop?brand=${slugify(product.brand)}` : '/shop';

  return (
    <>
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-8 py-6 md:py-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <BackLink fallback={brandHref} />
          <nav aria-label="Breadcrumb" className="text-body-sm text-on-surface-variant flex flex-wrap items-center gap-2">
            <Link href="/" className="hover:text-primary">Home</Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-primary">Shop All</Link>
            {product.brand && (
              <>
                <span>/</span>
                <Link href={brandHref} className="hover:text-primary">{product.brand}</Link>
              </>
            )}
            <span>/</span>
            <span className="text-on-surface">{product.name}</span>
          </nav>
        </div>

        <ProductPurchase key={`${product.id}-${shade ?? ''}`} product={product} initialVariantId={Number(shade) || undefined} />

        {/* Lens Care & FAQs (not for makeup) */}
        {product.brand !== MAKEUP && (
        <section id="faq" className="py-12 border-b border-outline-variant grid grid-cols-1 md:grid-cols-2 gap-10">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface mb-4">How to Use &amp; Care</h2>
            <ul className="flex flex-col gap-3 text-body-md text-on-surface-variant list-disc pl-5">
              <li>Wash and dry hands thoroughly with a lint-free towel before handling lenses.</li>
              <li>Always store lenses in fresh multi-purpose contact lens solution inside a clean case.</li>
              <li>Never rinse lenses or your lens case with tap water.</li>
              <li>Consult an optometrist or eye care professional if you experience any discomfort.</li>
            </ul>
          </div>
          <div>
            <h2 className="font-headline text-headline-md text-on-surface mb-4">Frequently Asked Questions</h2>
            <div className="flex flex-col gap-4">
              <details className="border border-outline-variant bg-surface-container-lowest p-4 rounded-sm" open>
                <summary className="text-title-md text-on-surface cursor-pointer">How do these shades look on dark brown eyes?</summary>
                <p className="text-body-md text-on-surface-variant pt-2">
                  All photographs on @lenses_shama are taken on natural dark brown eyes in daylight so you can see the true coverage before ordering.
                </p>
              </details>
              <details className="border border-outline-variant bg-surface-container-lowest p-4 rounded-sm">
                <summary className="text-title-md text-on-surface cursor-pointer">What is included in my order?</summary>
                <p className="text-body-md text-on-surface-variant pt-2">
                  Each box includes one pair (2 lenses) of your selected shade along with a complimentary travel lens case.
                </p>
              </details>
            </div>
          </div>
        </section>
        )}

        {/* Related */}
        {related.length > 0 && (
          <section className="py-12">
            <h2 className="font-headline text-headline-md text-on-surface mb-6">You May Also Love</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/product/${r.slug}`}
                  className="border border-outline-variant bg-surface-container-lowest hover:border-primary p-3 rounded-sm transition-colors"
                >
                  <div className="aspect-[4/5] overflow-hidden mb-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.image} alt={r.name} className="w-full h-full object-cover" />
                  </div>
                  <p className="text-label-md uppercase text-on-surface-variant">
                    {r.brand} • {r.color}
                  </p>
                  <h3 className="font-headline text-headline-sm text-on-surface">{r.name}</h3>
                  <p className="text-body-md text-on-surface tabular-nums pt-1">{fmtEGP(r.price)}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <CompactFooter className="" />
    </>
  );
}
