/**
 * Daily re-check of every live entry: re-reads the page it was verified from,
 * and checks the registration link still works. A change in the relevant text
 * (dates, fees, deadline) flips the entry to "changed_needs_review" via the
 * database trigger; it stays visible with a "re-checking" badge.
 */
import { db } from '../src/lib/db';
import { politeFetch, htmlToText, relevantHash, USER_AGENT } from './fetcher';
import { claudeConfigured } from '../src/lib/tracking/extract';

async function linkOk(url: string): Promise<{ ok: boolean; status: number; finalUrl: string }> {
  try {
    let res = await fetch(url, { method: 'HEAD', redirect: 'follow', headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(15_000) });
    if (res.status === 405 || res.status === 403) res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(15_000) });
    return { ok: res.ok, status: res.status, finalUrl: res.url };
  } catch { return { ok: false, status: 0, finalUrl: url }; }
}

export async function recheckOnce() {
  const sql = db();
  const rows = await sql<{ id: string; source_id: string; source_url: string; registration_url: string | null }[]>`
    SELECT id, source_id, source_url, registration_url FROM registration_windows
     WHERE verify_status IN ('verified','changed_needs_review') AND (closes_at IS NULL OR closes_at > now() - interval '2 days')`;
  let changed = 0;
  for (const r of rows) {
    const page = await politeFetch(r.source_url, r.source_id);
    const link = r.registration_url ? await linkOk(r.registration_url) : null;
    if (link) await sql`INSERT INTO link_checks (url, http_status, final_url, ok) VALUES (${r.registration_url}, ${link.status || null}, ${link.finalUrl}, ${link.ok})`;
    if (!page.ok) continue; // a failed fetch is a health problem, not a content change
    // With Claude set up, the tracker reads changes and applies them; only flag a broken registration link here.
    if (claudeConfigured()) {
      await sql`UPDATE registration_windows SET last_checked_at = now() WHERE id = ${r.id}`;
      continue;
    }
    const hash = relevantHash(htmlToText(page.text)) + (link && !link.ok ? ':link-broken' : '');
    const [u] = await sql<{ verify_status: string }[]>`
      UPDATE registration_windows SET content_hash = ${hash}, last_checked_at = now() WHERE id = ${r.id} RETURNING verify_status`;
    if (u.verify_status === 'changed_needs_review') changed++;
  }
  return { checked: rows.length, changed };
}
