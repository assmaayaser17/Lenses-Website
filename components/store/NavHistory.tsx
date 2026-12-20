'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/Icon';

/* Remembers the previous in-store page (per tab, in sessionStorage) so product pages can offer
   a "Back to Wonder Look"-style link that returns to exactly where the shopper came from —
   same brand tab, same color, same scroll position. */

const KEY = 'shama:nav';
type Nav = { prev: string | null; cur: string | null };

const read = (): Nav => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '') as Nav;
  } catch {
    return { prev: null, cur: null };
  }
};
const write = (n: Nav) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(n));
  } catch {
    /* storage unavailable (private mode) — back links fall back to their default target */
  }
};
const pathOf = (url: string) => url.split('?')[0];
const here = () => window.location.pathname + window.location.search;

/** Records the current address. A filter change on the same page updates the current entry
 *  instead of becoming a new "previous page". */
function record() {
  const url = here();
  const n = read();
  if (n.cur === url) return;
  if (n.cur && pathOf(n.cur) === window.location.pathname) write({ prev: n.prev, cur: url });
  else write({ prev: n.cur, cur: url });
}

/** Replace the query string without a new history entry (filters, selected color…) and remember it. */
export function replaceQuery(qs: string) {
  const url = window.location.pathname + (qs ? `?${qs}` : '');
  if (url !== here()) window.history.replaceState(null, '', url);
  record();
}

/** Mounted once in the store layout. Only watches the pathname: reading search params here would
 *  re-render (and suspend) on every filter click, since Next routes history.replaceState calls. */
export function NavTracker() {
  const pathname = usePathname();
  useEffect(record, [pathname]);
  return null;
}

const titleCase = (slug: string) => slug.split('-').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

/** Human label for where a back link leads, e.g. "/shop?brand=wonder-look" → "Back to Wonder Look". */
export function backLabel(url: string): string {
  const [path, qs = ''] = url.split('?');
  const q = new URLSearchParams(qs);
  const brands = (q.get('brand') ?? '').split(',').filter(Boolean);
  if (path === '/shop') return brands.length === 1 ? `Back to ${titleCase(brands[0])}` : 'Back to Shop All';
  if (path.startsWith('/brand/')) return `Back to ${titleCase(path.slice('/brand/'.length))}`;
  if (path === '/shop-by-color') return q.get('color') ? `Back to ${q.get('color')} Lenses` : 'Back to Shop by Color';
  if (path === '/brands') return 'Back to Brands';
  if (path === '/cart') return 'Back to Cart';
  if (path === '/') return 'Back to Home';
  return 'Back';
}

/** Returns to the previous store page when there is one (keeping filters and scroll);
 *  otherwise — e.g. a product link opened from Instagram — goes to `fallback`. */
export function BackLink({ fallback }: { fallback: string }) {
  const router = useRouter();
  const [prev, setPrev] = useState<string | null>(null);

  useEffect(() => {
    const n = read();
    // The tracker may not have recorded this page yet when we mount.
    const p = n.cur === here() || (n.cur && pathOf(n.cur) === window.location.pathname) ? n.prev : n.cur;
    setPrev(p && p.startsWith('/') && !p.startsWith('//') && pathOf(p) !== window.location.pathname ? p : null);
  }, []);

  const target = prev ?? fallback;
  return (
    <Link
      href={target}
      onClick={(e) => {
        if (!prev || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        router.back();
      }}
      className="group inline-flex items-center gap-2 text-label-lg uppercase tracking-wider text-on-surface hover:text-primary transition-colors"
    >
      <span className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant group-hover:border-primary transition-colors">
        <Icon name="arrow_back" className="text-body-lg" />
      </span>
      <span>{backLabel(target)}</span>
    </Link>
  );
}
