'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { IMG } from '@/lib/images';
import { useAdminShell } from './AdminShell';

type Crumb = { label: string; href?: string };

/** Sticky page header used by every admin screen. */
export function AdminTopbar({
  title,
  crumbs,
  back,
  search,
  searchGo,
  actions,
  hideMenuButton,
}: {
  title: string;
  crumbs: Crumb[];
  /** show the square "back" arrow button before the title (detail / form pages) */
  back?: string;
  search?: { placeholder: string; value: string; onChange: (v: string) => void; width?: string };
  /** search box that jumps to another page on Enter, e.g. { placeholder, href: '/admin/products' } */
  searchGo?: { placeholder: string; href: string };
  actions?: React.ReactNode;
  hideMenuButton?: boolean;
}) {
  const { open } = useAdminShell();
  const router = useRouter();
  return (
    <header className="sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant">
      <div className="h-20 px-4 md:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {!hideMenuButton && (
            <button type="button" aria-label="Open navigation" onClick={open} className="lg:hidden inline-flex items-center justify-center w-10 h-10 text-on-surface hover:text-primary border border-outline-variant rounded-sm">
              <Icon name="menu" className="text-title-md" />
            </button>
          )}
          {back && (
            <Link href={back} aria-label="Back" className="inline-flex items-center justify-center w-10 h-10 border border-outline-variant rounded-sm text-on-surface hover:text-primary shrink-0">
              <Icon name="arrow_back" className="text-title-md" />
            </Link>
          )}
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-on-surface-variant">
              {crumbs.map((c, i) => (
                <span key={i} className="flex items-center gap-1.5 min-w-0">
                  {i > 0 && <Icon name="chevron_right" className="text-body-sm" />}
                  {c.href ? (
                    <Link href={c.href} className="hover:text-primary">{c.label}</Link>
                  ) : (
                    <span className="text-primary truncate">{c.label}</span>
                  )}
                </span>
              ))}
            </nav>
            <h1 className="font-headline text-headline-sm md:text-headline-md text-on-surface leading-tight truncate">{title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-4 shrink-0">
          {search && (
            <div className={`hidden md:flex items-center relative ${search.width ?? 'w-60'}`}>
              <Icon name="search" className="text-body-lg text-on-surface-variant absolute left-3" />
              <input
                type="search"
                value={search.value}
                onChange={(e) => search.onChange(e.target.value)}
                placeholder={search.placeholder}
                className="w-full pl-9 pr-3 py-2 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-sm text-on-surface placeholder:text-on-surface-variant"
              />
            </div>
          )}
          {searchGo && (
            <form
              className="hidden md:flex items-center relative w-64"
              onSubmit={(e) => {
                e.preventDefault();
                const q = String(new FormData(e.currentTarget).get('q') ?? '').trim();
                router.push(`${searchGo.href}${q ? `?q=${encodeURIComponent(q)}` : ''}`);
              }}
            >
              <Icon name="search" className="text-body-lg text-on-surface-variant absolute left-3" />
              <input
                name="q"
                type="search"
                placeholder={searchGo.placeholder}
                className="w-full pl-9 pr-3 py-2 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-sm text-on-surface placeholder:text-on-surface-variant"
              />
            </form>
          )}
          {actions}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG.founder} alt="Shama Shabana" className="w-9 h-9 rounded-full object-cover object-top border border-outline hidden sm:block" />
        </div>
      </div>
    </header>
  );
}

export const btnPrimary =
  'inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded-sm hover:bg-charcoal text-label-lg uppercase tracking-wider transition-colors';
export const btnOutline =
  'px-4 py-2.5 border border-outline text-on-surface hover:border-primary rounded-sm text-label-md uppercase tracking-wider transition-colors';
