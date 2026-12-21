'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useState } from 'react';
import { logout } from '@/lib/actions/auth';
import { Icon } from '@/components/ui/Icon';
import { IMG } from '@/lib/images';

const Ctx = createContext<{ open: () => void }>({ open: () => {} });
export const useAdminShell = () => useContext(Ctx);

const NAV = [
  { href: '/admin', label: 'Overview', icon: 'dashboard', match: (p: string) => p === '/admin' },
  { href: '/admin/brands', label: 'Brands', icon: 'sell', match: (p: string) => p.startsWith('/admin/brands') },
  { href: '/admin/products', label: 'Products', icon: 'inventory_2', match: (p: string) => p.startsWith('/admin/products') },
  { href: '/admin/collections', label: 'Collections', icon: 'auto_awesome_mosaic', match: (p: string) => p.startsWith('/admin/collections') },
  { href: '/admin/shades', label: 'Lens Shades', icon: 'visibility', match: (p: string) => p.startsWith('/admin/shades') },
  { href: '/admin/extras', label: 'Makeup & Cases', icon: 'brush', match: (p: string) => p.startsWith('/admin/extras') },
  { href: '/admin/orders', label: 'Orders', icon: 'receipt_long', match: (p: string) => p.startsWith('/admin/orders') },
];

export function AdminShell({ children, admin }: { children: React.ReactNode; admin: { name: string } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <Ctx.Provider value={{ open: () => setOpen(true) }}>
      {open && <div onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-charcoal/40 lg:hidden" />}
      <aside
        className={`${open ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-50 lg:static lg:flex flex-col w-64 shrink-0 bg-surface-container-lowest border-r border-outline-variant min-h-screen`}
      >
        <div className="relative px-4 pt-4 pb-3 border-b border-outline-variant">
          <Link href="/admin" className="flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMG.adminLogoWide} alt="Lenses Shama" width={600} height={320} className="w-full h-auto rounded-sm" />
            <span className="text-label-sm uppercase tracking-widest text-primary">Catalog Manager</span>
          </Link>
          <button type="button" aria-label="Close sidebar" onClick={() => setOpen(false)} className="lg:hidden absolute top-2 right-2 inline-flex items-center justify-center w-8 h-8 bg-surface-container-lowest/80 text-on-surface-variant hover:text-primary rounded-full">
            <Icon name="close" className="text-title-md" />
          </button>
        </div>

        <nav aria-label="Product Management Navigation" className="flex-1 p-4 flex flex-col gap-1.5">
          {NAV.map((n) => {
            const active = n.match(pathname);
            return (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-sm transition-colors ${
                  active
                    ? 'bg-surface-container text-on-primary-container border border-outline'
                    : 'text-on-surface hover:bg-surface-container-low hover:text-primary'
                }`}
              >
                <Icon name={n.icon} fill={active} className="text-title-md shrink-0" />
                <span className="text-body-md">{n.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-outline-variant flex flex-col gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMG.founder} alt={admin.name} className="w-10 h-10 rounded-full object-cover object-top border border-outline shrink-0" />
            <div className="min-w-0">
              <p className="text-body-md text-on-surface truncate">{admin.name}</p>
              <p className="text-body-sm text-on-surface-variant truncate">Admin Profile</p>
            </div>
          </div>
          <form action={logout}>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 border border-outline-variant hover:border-primary rounded-sm text-label-md uppercase tracking-wider text-on-surface hover:text-primary transition-colors"
            >
              <Icon name="logout" className="text-body-lg" />
              <span>Logout</span>
            </button>
          </form>
        </div>
      </aside>
      <div className="flex-1 min-w-0 flex flex-col">{children}</div>
    </Ctx.Provider>
  );
}
