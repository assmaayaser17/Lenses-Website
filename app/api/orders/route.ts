import { NextResponse } from 'next/server';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import { createOrder, OrderError, orderSchema } from '@/lib/orders';

export async function POST(req: Request) {
  if (!rateLimit(`order:${clientIp(req)}`, 8, 10 * 60_000))
    return NextResponse.json({ error: 'Too many attempts. Please try again in a few minutes.' }, { status: 429 });

  const parsed = orderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: issue.message, field: String(issue.path[0] ?? '') }, { status: 400 });
  }
  try {
    const order = await createOrder(parsed.data);
    return NextResponse.json({ ok: true, ...order });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 409 });
    console.error('order failed', e);
    return NextResponse.json({ error: 'Something went wrong while placing your order. Please try again.' }, { status: 500 });
  }
}
