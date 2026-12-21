import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/admin/LoginForm';
import { getSession } from '@/lib/auth';
import { IMG } from '@/lib/images';

export const metadata: Metadata = { title: 'Admin Login — Lenses Shama', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getSession()) redirect('/admin');
  const { next } = await searchParams;
  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md border border-outline-variant bg-surface-container-lowest p-8 md:p-10 rounded-sm flex flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG.adminLogo} alt="Lenses Shama" width={640} height={640} className="w-44 h-44 rounded-sm border border-outline-variant object-cover" />
          <div>
            <p className="text-label-md uppercase tracking-widest text-primary mb-1">Catalog Manager</p>
            <h1 className="font-headline text-headline-md text-on-surface">Sign in to your dashboard</h1>
          </div>
        </div>
        <LoginForm next={next} />
      </div>
    </main>
  );
}
