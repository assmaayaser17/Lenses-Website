/* Usage: npm run admin:password -- you@example.com "new password" */
import bcrypt from 'bcryptjs';
import { getDb } from '../lib/db';

async function main() {
const [emailArg, password] = process.argv.slice(2);
if (!emailArg || !password || password.length < 8) {
  console.error('Usage: npm run admin:password -- <email> <password (min 8 chars)>');
  process.exit(1);
}
const db = await getDb();
const email = emailArg.toLowerCase();
const hash = bcrypt.hashSync(password, 12);
const res = await db.prepare('UPDATE admins SET password_hash = ? WHERE email = ?').run(hash, email);
if (res.changes === 0) {
  await db.prepare('INSERT INTO admins (email, name, password_hash) VALUES (?,?,?)').run(email, 'Admin', hash);
  console.log(`Created admin ${email}`);
} else console.log(`Updated password for ${email}`);
}

main();
