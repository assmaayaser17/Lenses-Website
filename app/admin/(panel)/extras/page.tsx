import { ExtrasAdmin } from '@/components/admin/ExtrasAdmin';
import { listExtras } from '@/lib/queries';

export default async function ExtrasPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { new: n } = await searchParams;
  return <ExtrasAdmin items={await listExtras()} openNew={n === '1'} />;
}
