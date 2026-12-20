import { readImage } from '@/lib/uploads';

// Serves admin-uploaded images from the database (works on Vercel without a disk or a rebuild).
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-z0-9-]+\.(jpg|png|webp)$/.test(name)) return new Response('Not found', { status: 404 });
  const img = await readImage(name);
  if (!img) return new Response('Not found', { status: 404 });
  return new Response(img.data as BodyInit, {
    headers: { 'Content-Type': img.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
}
