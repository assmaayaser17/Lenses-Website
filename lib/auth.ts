import { SignJWT, jwtVerify } from 'jose';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export const COOKIE = 'shama_admin';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

let cachedSecret: Uint8Array | null = null;
function secret(): Uint8Array {
  if (cachedSecret) return cachedSecret;
  let s = process.env.AUTH_SECRET;
  if (!s) {
    // No env var: generate a random secret once and keep it next to the database.
    const file = path.join(process.cwd(), 'data', '.auth-secret');
    try {
      s = fs.readFileSync(file, 'utf8').trim();
    } catch {
      s = crypto.randomBytes(32).toString('hex');
      try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, s, { mode: 0o600 });
      } catch {
        // Read-only hosts (Vercel): the secret must come from the environment.
        throw new Error('AUTH_SECRET is not set. Add it to the environment variables (e.g. Vercel → Settings → Environment Variables).');
      }
    }
  }
  cachedSecret = new TextEncoder().encode(s);
  return cachedSecret;
}

export type Session = { id: number; email: string; name: string };

export async function createSessionToken(s: Session): Promise<string> {
  return new SignJWT({ email: s.email, name: s.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(s.id))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
}

export async function verifySessionToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    return { id: Number(payload.sub), email: String(payload.email), name: String(payload.name) };
  } catch {
    return null;
  }
}

export async function setSessionCookie(s: Session) {
  const jar = await cookies();
  jar.set(COOKIE, await createSessionToken(s), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_INSECURE !== '1',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(COOKIE);
}

export async function getSession(): Promise<Session | null> {
  return verifySessionToken((await cookies()).get(COOKIE)?.value);
}

/** Use at the top of every admin page / server action / route handler. */
export async function requireAdmin(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect('/admin/login');
  return s;
}
