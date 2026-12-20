import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';

const body = z.object({ ids: z.array(z.number().int()).max(60) });

/** Returns the current price / availability of cart lines so the UI never shows stale data. */
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const db = getDb();
  const out: Record<number, unknown> = {};
  for (const id of parsed.data.ids) {
    const r = db
      .prepare(
        `SELECT v.id, v.stock, v.available, s.name AS shade, s.image AS shade_image,
                p.id AS product_id, p.slug, p.name, p.brand, p.price, p.status
         FROM variants v JOIN shades s ON s.id = v.shade_id JOIN products p ON p.id = v.product_id WHERE v.id = ?`,
      )
      .get(id) as Record<string, string | number> | undefined;
    if (!r || r.status === 'Draft') continue;
    out[id] = {
      variantId: r.id,
      productId: r.product_id,
      slug: r.slug,
      name: r.name,
      brand: r.brand,
      shade: r.shade,
      price: r.price,
      img: r.shade_image,
      stock: r.stock,
      unavailable: r.status !== 'Active' || !r.available || Number(r.stock) <= 0,
    };
  }
  return NextResponse.json({ items: out });
}
