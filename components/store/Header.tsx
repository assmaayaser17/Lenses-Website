'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { IMG } from '@/lib/images';
import { WHATSAPP_NUMBER } from '@/lib/whatsapp';
import { useCart } from './CartProvider';
import { SocialIconRow } from './SocialIcons';

const NAV = [
  { href: '/', label: 'Home', match: (p: string) => p === '/' },
  { href: '/shop', label: 'Shop All', match: (p: string) => p.startsWith('/shop') && !p.startsWith('/shop-by-color') },
  { href: '/shop-by-color', label: 'Shop by Color', match: (p: string) => p.startsWith('/shop-by-color') },
  { href: '/brands', label: 'Brands', match: (p: string) => p.startsWith('/brand') && p !== '/brand/makeup' },
  { href: '/brand/makeup', label: 'Makeup', match: (p: string) => p === '/brand/makeup' },
  { href: '/#best-sellers', label: 'Best Sellers', match: () => false },
  { href: '/#brand-story', label: 'About Us', match: () => false },
  { href: '#footer-contact', label: 'Contact', match: () => false },
];

export function Brand({ className = '' }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center shrink-0 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={IMG.logoWordmark} alt="Lenses Shama" width={1103} height={184} className="h-8 min-[380px]:h-9 sm:h-11 md:h-12 lg:h-9 xl:h-14 w-auto shrink-0" />
    </Link>
  );
}

function SearchDrawer({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const onShop = pathname === '/shop';
  const [value, setValue] = useState(onShop ? params.get('q') ?? '' : '');

  const apply = (q: string, replace: boolean) => {
    const sp = new URLSearchParams(onShop ? params.toString() : '');
    if (q) sp.set('q', q);
    else sp.delete('q');
    const url = `/shop${sp.toString() ? `?${sp}` : ''}`;
    replace ? router.replace(url, { scroll: false }) : router.push(url);
  };

  return (
    <div className="border-t border-outline-variant bg-surface-container-low">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          apply(value.trim(), false);
          if (!onShop) onClose();
        }}
        className="max-w-[1280px] mx-auto px-4 md:px-8 py-3 flex items-center gap-3"
      >
        <Icon name="search" className="text-on-surface-variant text-title-md" />
        <input
          autoFocus
          type="search"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (onShop) apply(e.target.value.trim(), true);
          }}
          placeholder={
            onShop
              ? 'Filter catalog by name, shade, or brand...'
              : 'Search shades, collections, or brands (e.g. Hazel Wonder, Secret Gray)...'
          }
          className="w-full bg-transparent border-0 focus:ring-0 text-body-md text-on-surface placeholder:text-on-surface-variant"
        />
        {!onShop && (
          <Link href="/shop" className="text-label-md uppercase tracking-wider text-primary whitespace-nowrap">
            Browse All
          </Link>
        )}
      </form>
    </div>
  );
}

export function StoreHeader() {
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 h-20 md:h-24 flex items-center justify-between gap-2 sm:gap-4">
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setMenu((v) => !v)}
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 text-on-surface hover:text-primary"
        >
          <Icon name="menu" className="text-headline-sm" />
        </button>

        <Brand />

        <nav aria-label="Primary" className="hidden lg:flex items-center gap-4 xl:gap-7 whitespace-nowrap">
          {NAV.map((n) =>
            n.match(pathname) ? (
              <Link key={n.label} href={n.href} className="text-label-lg text-primary border-b border-primary pb-0.5">
                {n.label}
              </Link>
            ) : (
              <Link key={n.label} href={n.href} className="text-label-lg text-on-surface hover:text-primary transition-colors">
                {n.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex items-center gap-1 md:gap-2">
          <button
            type="button"
            aria-label="Search lenses"
            onClick={() => setSearch((v) => !v)}
            className="inline-flex items-center justify-center w-10 h-10 text-on-surface hover:text-primary rounded-sm transition-colors duration-state-change"
          >
            <Icon name="search" className="text-title-md" />
          </button>
          <BagLink />
          {WHATSAPP_NUMBER && (
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with us on WhatsApp"
              className="hidden sm:inline-flex items-center justify-center w-10 h-10 text-on-surface hover:text-primary rounded-sm transition-colors duration-state-change"
            >
              <Icon name="chat" className="text-title-md" />
            </a>
          )}
        </div>
      </div>

      {search && (
        <Suspense fallback={null}>
          <SearchDrawer onClose={() => setSearch(false)} />
        </Suspense>
      )}

      {menu && (
        <div className="lg:hidden border-t border-outline-variant bg-surface px-4 py-5 flex flex-col gap-4">
          {NAV.map((n) => (
            <Link
              key={n.label}
              href={n.href}
              onClick={() => setMenu(false)}
              className={`text-body-lg ${n.match(pathname) ? 'text-primary' : 'text-on-surface'}`}
            >
              {n.label}
            </Link>
          ))}
          {WHATSAPP_NUMBER && (
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-body-lg text-on-surface">
              <Icon name="chat" className="text-title-md" />
              Chat with us on WhatsApp
            </a>
          )}
          <SocialIconRow className="pt-3 border-t border-outline-variant" />
        </div>
      )}
    </header>
  );
}

/** Bag icon with the item count written beside it; the bag is sent to us on WhatsApp in one message. */
function BagLink() {
  const { ready, count } = useCart();
  // The count lives in this browser's storage, so it is only shown after hydration (the server can't know it).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const shown = mounted && ready && count > 0;
  return (
    <Link
      href="/cart"
      aria-label={shown ? `Your bag, ${count} item${count === 1 ? '' : 's'}` : 'Your bag'}
      className="inline-flex items-center gap-1 h-10 px-2 text-on-surface hover:text-primary rounded-sm transition-colors duration-state-change"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5.5 7.5h13l-1 12.25a1.5 1.5 0 0 1-1.5 1.25H8a1.5 1.5 0 0 1-1.5-1.25z" />
        <path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
      </svg>
      {shown && (
        <span
          aria-hidden="true"
          className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#1f9d55] text-white text-[11px] font-semibold leading-none tabular-nums"
          style={{ fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' }}
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}
