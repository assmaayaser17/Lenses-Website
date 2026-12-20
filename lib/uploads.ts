import crypto from 'node:crypto';
import { getDb } from './db';

/* Admin uploads are stored inside the database (uploads table), so they survive on hosts
   without a persistent disk (Vercel). Served by app/uploads/[name]/route.ts. */
export const MAX_UPLOAD = 6 * 1024 * 1024;

const TYPES = {
  jpg: { mime: 'image/jpeg', ok: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  png: { mime: 'image/png', ok: (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  webp: { mime: 'image/webp', ok: (b: Buffer) => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' },
} as const;

/** Validates the real file signature (not just the extension) and stores it under a random name. */
export async function saveImage(buf: Buffer): Promise<string | null> {
  const ext = (Object.keys(TYPES) as (keyof typeof TYPES)[]).find((k) => TYPES[k].ok(buf));
  if (!ext) return null;
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const db = await getDb();
  await db.prepare('INSERT INTO uploads (name, mime, data) VALUES (?,?,?)').run(name, TYPES[ext].mime, new Uint8Array(buf));
  return `/uploads/${name}`;
}

export async function readImage(name: string): Promise<{ mime: string; data: Uint8Array } | null> {
  const db = await getDb();
  const r = await db.prepare('SELECT mime, data FROM uploads WHERE name = ?').get<{ mime: string; data: ArrayBuffer | Uint8Array }>(name);
  return r ? { mime: r.mime, data: new Uint8Array(r.data) } : null;
}
