/**
 * Polite fetching for the workers: identifies itself, obeys robots.txt,
 * times out, retries with exponential backoff, and logs every run to
 * fetch_runs (which drives the admin health dashboard).
 */
import { createHash } from 'node:crypto';
import { get } from 'node:https';
import { db } from '../src/lib/db';

export const USER_AGENT = `SnookerWorldBot/0.1 (+${process.env.SITE_URL ?? 'http://localhost:3000'}/hi/sources)`;
const robotsCache = new Map<string, { rules: string[]; at: number }>();

async function disallowRules(origin: string): Promise<string[]> {
  const c = robotsCache.get(origin);
  if (c && Date.now() - c.at < 6 * 3600_000) return c.rules;
  let rules: string[] = [];
  try {
    const res = await fetch(`${origin}/robots.txt`, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(10_000) });
    if (res.ok) {
      const lines = (await res.text()).split(/\r?\n/).map((l) => l.replace(/#.*/, '').trim());
      let applies = false;
      for (const l of lines) {
        const [k, ...rest] = l.split(':'); const v = rest.join(':').trim();
        if (/^user-agent$/i.test(k)) applies = v === '*' || /snookerworld/i.test(v);
        else if (applies && /^disallow$/i.test(k) && v) rules.push(v);
      }
    }
  } catch { rules = []; }
  robotsCache.set(origin, { rules, at: Date.now() });
  return rules;
}

export async function robotsAllows(url: string): Promise<boolean> {
  const u = new URL(url);
  const rules = await disallowRules(u.origin);
  return !rules.some((r) => (u.pathname + u.search).startsWith(r.replace(/\*$/, '')));
}

/** fetch() always gives up connecting after 10s; this waits as long as asked (no redirects). */
function patientGet(url: string, headers: Record<string, string>, timeoutMs: number): Promise<Response> {
  return new Promise((resolve, reject) => {
    get(url, { headers, signal: AbortSignal.timeout(timeoutMs) }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => resolve(new Response(Buffer.concat(chunks), { status: res.statusCode })));
      res.on('error', reject);
    }).on('error', reject);
  });
}

export interface FetchResult { ok: boolean; status: number; text: string; finalUrl: string; result: string }

export async function politeFetch(url: string, sourceId: string | null, attempts = 3, timeoutMs = 20_000): Promise<FetchResult> {
  const sql = db();
  const run = sourceId ? (await sql<{ id: number }[]>`INSERT INTO fetch_runs (source_id) VALUES (${sourceId}) RETURNING id`)[0] : null;
  let out: FetchResult = { ok: false, status: 0, text: '', finalUrl: url, result: 'http_error' };
  if (!(await robotsAllows(url))) {
    out.result = 'robots_blocked';
  } else {
    for (let i = 1; i <= attempts; i++) {
      try {
        const headers = { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' };
        const res = timeoutMs > 20_000
          ? await patientGet(url, headers, timeoutMs)
          : await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
        const text = res.ok ? (await res.text()).slice(0, 3_000_000) : '';
        out = { ok: res.ok, status: res.status, text, finalUrl: res.url || url, result: res.ok ? 'ok' : res.status === 429 ? 'rate_limited' : 'http_error' };
        if (res.ok || (res.status < 500 && res.status !== 429)) break;
      } catch (e) {
        out = { ok: false, status: 0, text: '', finalUrl: url, result: (e as Error).name === 'TimeoutError' ? 'timeout' : 'http_error' };
      }
      await new Promise((r) => setTimeout(r, 2 ** i * 1000 + Math.random() * 500)); // 2s, 4s, 8s + jitter
    }
  }
  if (run && sourceId) {
    await sql`UPDATE fetch_runs SET finished_at = now(), result = ${out.result}::fetch_result_t, http_status = ${out.status || null}
              WHERE id = ${run.id}`;
    await sql`UPDATE sources SET last_fetch_at = now(),
              last_success_at = CASE WHEN ${out.ok} THEN now() ELSE last_success_at END,
              consecutive_errors = CASE WHEN ${out.ok} THEN 0 ELSE consecutive_errors + 1 END WHERE id = ${sourceId}`;
  }
  return out;
}

/** Plain text with one line per block element (paragraph, cell, list item...). */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/tr|\/td|\/th|\/h[1-6]|\/section|\/article|\/dd|\/dt)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#039;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/[ \t\f\v\r]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{2,}/g, '\n').trim();
}

export function extractLinks(html: string, base: string): { url: string; text: string }[] {
  const out: { url: string; text: string }[] = [];
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    try {
      const url = new URL(m[1], base).toString();
      if (!/^https?:/.test(url)) continue;
      out.push({ url, text: htmlToText(m[2]).slice(0, 300) });
    } catch { /* bad href */ }
  }
  return out;
}

/** Strip tracking parameters so the same article from two links dedupes. */
export function canonicalUrl(u: string): string {
  const url = new URL(u);
  for (const k of [...url.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$|source$)/i.test(k)) url.searchParams.delete(k);
  url.hash = '';
  return url.toString().replace(/\/$/, '');
}

/**
 * Hash only the lines that matter for an entry (dates, fees, deadlines, venue),
 * so changing visitor counters or adverts don't trigger false "changed" flags.
 */
export function relevantHash(text: string): string {
  const keep = text.split(/\n|(?<=[.!?])\s+/)
    .filter((l) => /(clos|deadline|entr|\bfee|£|\$|€|₹|\brs\.?|\binr\b|\bgbp\b|\busd\b|venue|\b20\d\d\b|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|अंतिम|शुल्क|प्रवेश)/i.test(l))
    .join('\n');
  return createHash('sha256').update(keep).digest('hex');
}
