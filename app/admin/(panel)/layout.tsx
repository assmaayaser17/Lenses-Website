import { AdminShell } from '@/components/admin/AdminShell';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Catalog Manager — Lenses Shama', robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="flex flex-1 min-h-screen">
      <AdminShell admin={{ name: admin.name }}>{children}</AdminShell>
    </div>
  );
}
