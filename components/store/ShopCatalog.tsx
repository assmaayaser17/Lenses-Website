'use client';

import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { COLOR_FAMILIES } from '@/lib/config';
import { colorStats } from '@/lib/colors';
import { isPurchasable } from '@/lib/product-utils';
import { slugify } from '@/lib/slug';
import type { ProductCard as Product } from '@/lib/queries';
import { replaceQuery } from './NavHistory';
import { ProductCard } from './ProductCard';

type Col = { slug: string; name: string };

export function ShopCatalog({
  products,
  brands,
  collections,
  initialCollection,
  params,
}: {
  products: Product[];
  brands: string[];
  collections: Col[];
  initialCollection: string;
  /** The page's query string, read on the server (no client hook, so filter clicks don't re-suspend). */
  params: Record<string, string>;
}) {
  const query = (params.q ?? '').toLowerCase();

  // Filters live in the URL (?brand=wonder-look&color=Blue…) so the browser Back button and the
  // product page's back link return to the same view.
  // Initial filters come from the real address bar: after Back, Next can restore a cached render whose
  // server params predate our replaceState calls. On the first server render both are the same.
  const [start] = useState<Record<string, string>>(() =>
    typeof window === 'undefined' ? params : Object.fromEntries(new URLSearchParams(window.location.search)),
  );
  const listParam = (k: string) => (start[k] ?? '').split(',').filter(Boolean);
  const [collection, setCollection] = useState(() => collections.find((c) => c.slug === start.collection)?.slug ?? initialCollection);
  const [colors, setColors] = useState<string[]>(() => listParam('color').filter((c) => (COLOR_FAMILIES as readonly string[]).includes(c)));
  const [brandSel, setBrandSel] = useState<string[]>(() => {
    const wanted = listParam('brand');
    return brands.filter((b) => wanted.includes(slugify(b)));
  });
  const [price, setPrice] = useState(() => start.price ?? 'all');
  const [inStock, setInStock] = useState(() => start.stock === '1');
  const durations = [...new Set(products.map((p) => p.duration).filter(Boolean))].sort();
  const colorFamilies = useMemo(() => colorStats(products), [products]);
  const [durSel, setDurSel] = useState<string[]>(() => listParam('duration').filter((d) => durations.includes(d)));
  const [sort, setSort] = useState(() => start.sort ?? 'featured');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const put = (k: string, v: string, empty: string) => (v && v !== empty ? q.set(k, v) : q.delete(k));
    put('collection', collection, 'All');
    put('brand', brandSel.map(slugify).join(','), '');
    put('color', colors.join(','), '');
    put('duration', durSel.join(','), '');
    put('price', price, 'all');
    put('stock', inStock ? '1' : '', '');
    put('sort', sort, 'featured');
    replaceQuery(q.toString().replace(/%2C/g, ','));
  }, [collection, brandSel, colors, durSel, price, inStock, sort]);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const toggle = (list: string[], set: (v: string[]) => void, v: string) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const list = useMemo(() => {
    const out = products.filter((p) => {
      if (collection !== 'All' && p.collectionSlug !== collection) return false;
      if (colors.length && !colors.includes(p.color)) return false;
      if (brandSel.length && !brandSel.includes(p.brand)) return false;
      if (durSel.length && !durSel.includes(p.duration)) return false;
      if (inStock && !isPurchasable(p)) return false;
      if (price === 'under-250' && p.price >= 250) return false;
      if (price === '250-500' && (p.price < 250 || p.price > 500)) return false;
      if (price === 'over-500' && p.price <= 500) return false;
      if (query && ![p.name, p.brand, p.color].some((f) => f.toLowerCase().includes(query))) return false;
      return true;
    });
    if (sort === 'price-asc') out.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') out.sort((a, b) => b.price - a.price);
    else if (sort === 'best-selling') out.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller) || a.sort - b.sort);
    else if (sort === 'newest') out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else out.sort((a, b) => a.sort - b.sort);
    return out;
  }, [products, collection, colors, brandSel, durSel, inStock, price, query, sort]);

  const chips = [
    ...(collection !== 'All' ? [`${collections.find((c) => c.slug === collection)?.name ?? collection}`] : []),
    ...colors,
    ...brandSel,
    ...durSel,
  ];

  const reset = () => {
    setCollection('All');
    setColors([]);
    setBrandSel([]);
    setDurSel([]);
    setPrice('all');
    setInStock(false);
  };

  return (
    <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-8 py-8 md:py-12">
      {/* Page Header */}
      <div className="border-b border-outline-variant pb-8 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-label-md uppercase tracking-widest text-primary mb-2">Full Catalog</p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-2">Explore Our Collection</h1>
          <p className="text-body-md text-on-surface-variant max-w-xl">
            Browse our curated colored contact lenses by collection, shade, brand, and wear duration.
          </p>
        </div>
        <p className="text-body-md text-on-surface-variant tabular-nums">
          Showing {list.length} product{list.length === 1 ? '' : 's'}
        </p>
      </div>

      {/* Brand tabs */}
      {brands.length > 0 && (
        <nav aria-label="Filter by brand" className="flex flex-wrap items-center gap-2 mb-6">
          {[{ label: 'All Brands', value: null as string | null }, ...brands.map((b) => ({ label: b, value: b }))].map(({ label, value }) => {
            const active = value === null ? brandSel.length === 0 : brandSel.length === 1 && brandSel[0] === value;
            const count = value === null ? products.length : products.filter((p) => p.brand === value).length;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() => setBrandSel(value === null ? [] : [value])}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-sm border text-label-md uppercase tracking-wider transition-colors ${
                  active ? 'bg-primary text-on-primary border-primary' : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:border-primary'
                }`}
              >
                <span>{label}</span>
                <span className="tabular-nums opacity-80">({count})</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Chips & Sorting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2 border border-charcoal bg-surface-container-lowest text-on-surface rounded-sm text-label-md uppercase tracking-wider"
          >
            <Icon name="tune" className="text-body-lg" />
            <span>Filters</span>
          </button>
          <div className="flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <span
                key={c}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-container text-on-primary-container rounded-sm border border-outline text-body-sm"
              >
                {c}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          <label htmlFor="sort-select" className="text-label-md uppercase tracking-wider text-on-surface-variant">
            Sort by
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3 py-2 bg-surface-container-lowest border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md text-on-surface"
          >
            <option value="featured">Featured</option>
            <option value="best-selling">Best Selling</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="newest">New Arrivals</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Filter Sidebar */}
        <aside
          className={`${filtersOpen ? 'block' : 'hidden'} lg:block lg:col-span-3 border border-outline-variant bg-surface-container-lowest p-5 rounded-sm flex flex-col gap-6`}
        >
          {collections.length > 0 && (
          <div className="border-b border-outline-variant pb-5 mb-6">
            <h2 className="text-label-lg uppercase tracking-wider text-on-surface mb-3">Collection</h2>
            <div className="flex flex-col gap-2.5 text-body-md">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="radio" name="collection" checked={collection === 'All'} onChange={() => setCollection('All')} className="text-primary focus:ring-primary border-outline" />
                <span>All Collections</span>
              </label>
              {collections.map((c) => (
                <label key={c.slug} className="flex items-center gap-2.5 cursor-pointer">
                  <input type="radio" name="collection" checked={collection === c.slug} onChange={() => setCollection(c.slug)} className="text-primary focus:ring-primary border-outline" />
                  <span>{c.name}</span>
                </label>
              ))}
            </div>
          </div>
          )}

          <div className="border-b border-outline-variant pb-5">
            <h2 className="text-label-lg uppercase tracking-wider text-on-surface mb-3">Lens Color</h2>
            <div className="flex flex-col gap-2 text-body-md">
              {colorFamilies.map(({ name: c, count }) => (
                <label key={c} className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={colors.includes(c)} onChange={() => toggle(colors, setColors, c)} className="text-primary focus:ring-primary border-outline rounded-sm" />
                  <span className="flex-1">{c}</span>
                  <span className="text-on-surface-variant tabular-nums">{count}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="border-b border-outline-variant pb-5 mt-6">
            <h2 className="text-label-lg uppercase tracking-wider text-on-surface mb-3">Brand</h2>
            <div className="flex flex-col gap-2 text-body-md">
              {brands.map((b) => (
                <label key={b} className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={brandSel.includes(b)} onChange={() => toggle(brandSel, setBrandSel, b)} className="text-primary focus:ring-primary border-outline rounded-sm" />
                  <span>{b}</span>
                </label>
              ))}
            </div>
          </div>

          {durations.length > 0 && (
            <div className="border-b border-outline-variant pb-5 mt-6">
              <h2 className="text-label-lg uppercase tracking-wider text-on-surface mb-3">Duration</h2>
              <div className="flex flex-col gap-2 text-body-md">
                {durations.map((d) => (
                  <label key={d} className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={durSel.includes(d)} onChange={() => toggle(durSel, setDurSel, d)} className="text-primary focus:ring-primary border-outline rounded-sm" />
                    <span>{d}</span>
                    <span className="text-body-sm text-on-surface-variant tabular-nums">({products.filter((p) => p.duration === d).length})</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-4 mt-6">
            <div>
              <h2 className="text-label-lg uppercase tracking-wider text-on-surface mb-3">Price (EGP)</h2>
              <select
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md"
              >
                <option value="all">All Prices</option>
                <option value="under-250">Under 250 EGP</option>
                <option value="250-500">250 – 500 EGP</option>
                <option value="over-500">Over 500 EGP</option>
              </select>
            </div>
            <label className="flex items-center gap-2.5 cursor-pointer text-body-md pt-1">
              <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} className="text-primary focus:ring-primary border-outline rounded-sm" />
              <span>In Stock Only</span>
            </label>
            <button type="button" onClick={reset} className="text-left text-label-md uppercase tracking-wider text-primary hover:text-charcoal pt-2">
              Reset All Filters
            </button>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {list.length === 0 ? (
            <div className="border border-outline-variant bg-surface-container-lowest p-10 text-center rounded-sm">
              <p className="font-headline text-headline-sm text-on-surface mb-2">No lenses match your filters</p>
              <p className="text-body-md text-on-surface-variant mb-6">Try removing a filter or browsing the full catalog.</p>
              <button type="button" onClick={reset} className="inline-flex items-center justify-center px-6 py-3 bg-primary text-on-primary rounded-sm text-label-lg uppercase tracking-wider">
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 items-stretch">
              {list.map((p) => (
                <ProductCard key={p.id} product={p} action="view" showShadeCount />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
