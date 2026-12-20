'use server';

import bcrypt from 'bcryptjs';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { clearSessionCookie, setSessionCookie } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { rateLimit } from '@/lib/rate-limit';

// Pre-computed hash so a wrong e-mail costs the same time as a wrong password.
const DUMMY = bcrypt.hashSync('not-a-real-password', 12);

export type LoginState = { error?: string; email?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = z
    .object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200), next: z.string().optional() })
    .safeParse({ email: form.get('email'), password: form.get('password'), next: form.get('next') ?? undefined });
  if (!parsed.success) return { error: 'Please enter your e-mail and password.' };

  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'local';
  if (!rateLimit(`login:${ip}`, 8, 10 * 60_000) || !rateLimit(`login:${parsed.data.email}`, 6, 10 * 60_000))
    return { error: 'Too many attempts. Please wait a few minutes and try again.', email: parsed.data.email };

  const db = await getDb();
  const row = await db
    .prepare('SELECT id, email, name, password_hash FROM admins WHERE email = ?')
    .get<{ id: number; email: string; name: string; password_hash: string }>(parsed.data.email);
  const ok = await bcrypt.compare(parsed.data.password, row?.password_hash ?? DUMMY);
  if (!row || !ok) return { error: 'Incorrect e-mail or password.', email: parsed.data.email };

  await setSessionCookie({ id: row.id, email: row.email, name: row.name });
  const next = parsed.data.next;
  redirect(next && next.startsWith('/admin') && !next.startsWith('//') ? next : '/admin');
}

export async function logout() {
  await clearSessionCookie();
  redirect('/');
}
