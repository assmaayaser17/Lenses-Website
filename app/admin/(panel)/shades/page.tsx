import { ShadesAdmin } from '@/components/admin/ShadesAdmin';
import { listShades } from '@/lib/queries';

export default async function ShadesPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { new: n } = await searchParams;
  return <ShadesAdmin shades={await listShades()} openNew={n === '1'} />;
}
