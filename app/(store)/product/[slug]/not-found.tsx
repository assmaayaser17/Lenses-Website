import Link from 'next/link';
import { CompactFooter } from '@/components/store/Footer';

export default function NotFound() {
  return (
    <>
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-8 py-20 text-center">
        <p className="text-label-md uppercase tracking-widest text-primary mb-2">404</p>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-3">This shade has left the collection</h1>
        <p className="text-body-md text-on-surface-variant mb-8">The product you are looking for is no longer available.</p>
        <Link href="/shop" className="inline-flex items-center justify-center px-7 py-3.5 bg-primary text-on-primary rounded-sm text-label-lg uppercase tracking-wider">
          Explore Collection
        </Link>
      </main>
      <CompactFooter />
    </>
  );
}
