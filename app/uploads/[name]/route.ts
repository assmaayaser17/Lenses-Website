import fs from 'node:fs';
import path from 'node:path';
import { MIME_BY_EXT, UPLOAD_DIR } from '@/lib/uploads';

// Serves admin-uploaded images from data/uploads (works in production without a rebuild).
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const m = /^[a-z0-9-]+\.(jpg|png|webp)$/.exec(name);
  if (!m) return new Response('Not found', { status: 404 });
  const file = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(file)) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(fs.readFileSync(file)), {
    headers: { 'Content-Type': MIME_BY_EXT[m[1]], 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
}
