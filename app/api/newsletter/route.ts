import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { clientIp, rateLimit } from '@/lib/rate-limit';

export async function POST(req: Request) {
  if (!rateLimit(`news:${clientIp(req)}`, 5, 10 * 60_000)) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  const parsed = z.object({ email: z.string().trim().toLowerCase().email().max(160) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
  await (await getDb()).prepare('INSERT OR IGNORE INTO subscribers (email) VALUES (?)').run(parsed.data.email);
  return NextResponse.json({ ok: true });
}
