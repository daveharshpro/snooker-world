import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { db } from './db';

const COOKIE = 'sw_staff';
const MAX_AGE = 60 * 60 * 12; // 12 hours
let dummyHash: string | undefined;

export type Role = 'admin' | 'editor' | 'translator' | 'viewer';
export interface Staff { id: string; email: string; display_name: string; role: Role }

function key() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET must be set (32+ characters)');
  return new TextEncoder().encode(s);
}

export async function signIn(email: string, password: string): Promise<Staff | null> {
  const rows = await db()<(Staff & { password_hash: string | null; active: boolean })[]>`
    SELECT id, email, display_name, role, password_hash, active FROM staff_users WHERE email = ${email}`;
  const u = rows[0];
  // Compare even when the user is missing, so response time doesn't reveal which emails exist.
  dummyHash ??= await bcrypt.hash('not-a-real-password', 12);
  const hash = u?.password_hash ?? dummyHash;
  const ok = await bcrypt.compare(password, hash);
  if (!u || !u.active || !u.password_hash || !ok) return null;
  const token = await new SignJWT({ sub: u.id, role: u.role })
    .setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: MAX_AGE,
  });
  return { id: u.id, email: u.email, display_name: u.display_name, role: u.role };
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}

export async function currentStaff(): Promise<Staff | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    const rows = await db()<Staff[]>`
      SELECT id, email, display_name, role FROM staff_users WHERE id = ${String(payload.sub)} AND active`;
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

/** Use at the top of every admin page and server action. */
export async function requireStaff(roles: Role[] = ['admin', 'editor', 'translator', 'viewer']): Promise<Staff> {
  const s = await currentStaff();
  if (!s) redirect('/admin/login');
  if (!roles.includes(s.role)) redirect('/admin?denied=1');
  return s;
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}
