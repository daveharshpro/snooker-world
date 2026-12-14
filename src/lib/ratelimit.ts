import 'server-only';
import { headers } from 'next/headers';
import Redis from 'ioredis';

const g = globalThis as unknown as { __rl?: Redis | null; __rlMem?: Map<string, { n: number; exp: number }> };

function redis(): Redis | null {
  if (g.__rl !== undefined) return g.__rl;
  g.__rl = process.env.REDIS_URL ? new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 1, lazyConnect: true }) : null;
  return g.__rl;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get('x-forwarded-for')?.split(',')[0] ?? h.get('x-real-ip') ?? 'unknown').trim();
}

/** Fixed-window limiter. Returns true when the request is allowed. */
export async function rateLimit(bucket: string, limit: number, windowSec: number): Promise<boolean> {
  const key = `rl:${bucket}:${await clientIp()}`;
  const r = redis();
  if (r) {
    try {
      const n = await r.incr(key);
      if (n === 1) await r.expire(key, windowSec);
      return n <= limit;
    } catch {
      /* fall through to memory if Redis is down */
    }
  }
  g.__rlMem ??= new Map();
  const now = Date.now();
  const e = g.__rlMem.get(key);
  if (!e || e.exp < now) { g.__rlMem.set(key, { n: 1, exp: now + windowSec * 1000 }); return true; }
  e.n++;
  return e.n <= limit;
}
