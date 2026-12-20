import Link from 'next/link';
import { SITE, SOCIAL } from '@/lib/config';
import { WHATSAPP_NUMBER } from '@/lib/whatsapp';
import { NewsletterForm } from './NewsletterForm';
import { SocialIconRow, SocialList } from './SocialIcons';

export function AnnouncementBar() {
  return (
    <div className="bg-surface-container text-on-primary-container border-b border-outline-variant">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-2 text-center">
        <p className="text-body-sm tracking-wide">
          Complimentary Cairo &amp; Giza delivery on orders over 1,200 EGP • Order easily on WhatsApp
        </p>
      </div>
    </div>
  );
}

export function CompactFooter({ className = 'mt-12' }: { className?: string }) {
  return (
    <footer id="footer-contact" className={`border-t border-outline-variant bg-surface-container-low ${className}`}>
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-body-sm text-on-surface-variant">
        <p>© 2026 Lenses Shama ({SITE.handle}). Cairo, Egypt.</p>
        <SocialIconRow />
        <p>
          Orders confirmed on WhatsApp ·{' '}
          <Link href="/admin/login" className="hover:text-primary underline-offset-2 hover:underline">
            Admin
          </Link>
        </p>
      </div>
    </footer>
  );
}

export function FullFooter({ collections }: { collections: { slug: string; name: string }[] }) {
  return (
    <footer id="footer-contact" className="border-t border-outline-variant bg-surface">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-outline-variant">
          <div className="lg:col-span-5 flex flex-col gap-4">
            <h3 className="font-headline text-headline-md text-on-surface">Join the Lenses Shama Edit</h3>
            <p className="text-body-md text-on-surface-variant max-w-md">
              Be the first to know about new shade drops, restocks, and exclusive Cairo &amp; Alexandria offers.
            </p>
            <NewsletterForm />
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div className="flex flex-col gap-3">
              <h4 className="text-label-lg uppercase tracking-wider text-on-surface">Shop</h4>
              <Link href="/shop" className="text-body-md text-on-surface-variant hover:text-primary">Shop All Lenses</Link>
              <Link href="/shop-by-color" className="text-body-md text-on-surface-variant hover:text-primary">Shop by Color</Link>
              <Link href="/brands" className="text-body-md text-on-surface-variant hover:text-primary">Shop by Brand</Link>
              {collections.slice(0, 2).map((c) => (
                <Link key={c.slug} href={`/shop?collection=${c.slug}`} className="text-body-md text-on-surface-variant hover:text-primary">
                  {c.name}
                </Link>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              <h4 className="text-label-lg uppercase tracking-wider text-on-surface">Customer Care</h4>
              <a href="#footer-contact" className="text-body-md text-on-surface-variant hover:text-primary">Shipping Information</a>
              <a href="#footer-contact" className="text-body-md text-on-surface-variant hover:text-primary">Returns Policy</a>
              <Link href="/shop" className="text-body-md text-on-surface-variant hover:text-primary">FAQs &amp; Lens Care</Link>
              <a href={`mailto:${SITE.email}`} className="text-body-md text-on-surface-variant hover:text-primary">{SITE.email}</a>
            </div>

            <div className="flex flex-col gap-3">
              <h4 className="text-label-lg uppercase tracking-wider text-on-surface">Connect &amp; Pay</h4>
              <SocialList links={SOCIAL.store} />
              <p className="text-label-md uppercase tracking-wider text-on-surface pt-2">Shama Shabana</p>
              <SocialList links={SOCIAL.founder} />
              {WHATSAPP_NUMBER ? (
                <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="text-body-md text-on-surface-variant hover:text-primary">
                  WhatsApp us
                </a>
              ) : null}
              <p className="text-body-md text-on-surface-variant">Cairo, Egypt</p>
              <p className="text-body-sm text-on-surface-variant pt-1">Orders confirmed on WhatsApp</p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-body-sm text-on-surface-variant">
          <p>© 2026 Lenses Shama. All rights reserved.</p>
          <SocialIconRow />
          <p>
            Editorial catalog for {SITE.handle} ·{' '}
            <Link href="/admin/login" className="hover:text-primary underline-offset-2 hover:underline">
              Admin
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
