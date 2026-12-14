/**
 * Gap monitoring: compares official calendars against what the portal has.
 * Every event on an official calendar page that we can't match to a tournament
 * becomes an open gap on the admin dashboard.
 */
import { db } from '../src/lib/db';
import { politeFetch, extractLinks } from './fetcher';

const CALENDARS: Record<string, RegExp> = {
  wst: /\/tournaments\/[^/]+\/?$/i,
  'wpbsa-snookerscores': /\/tournament-manager\/[^/]+\/?$/i,
};

export async function gapsOnce() {
  const sql = db();
  const sources = await sql<{ id: string; slug: string; feed_url: string }[]>`
    SELECT id, slug, feed_url FROM sources WHERE active AND slug = ANY(${Object.keys(CALENDARS)}) AND feed_url IS NOT NULL`;
  let gaps = 0;
  for (const s of sources) {
    const res = await politeFetch(s.feed_url, s.id);
    if (!res.ok) continue;
    const events = extractLinks(res.text, res.finalUrl).filter((l) => CALENDARS[s.slug].test(new URL(l.url).pathname) && l.text.length > 4);
    for (const e of new Map(events.map((x) => [x.url, x])).values()) {
      const [m] = await sql<{ id: string }[]>`
        SELECT id FROM tournaments WHERE official_url = ${e.url} OR similarity(name_original, ${e.text}) > 0.45
        ORDER BY similarity(name_original, ${e.text}) DESC LIMIT 1`;
      const open = await sql`SELECT 1 FROM coverage_checks WHERE expected_url = ${e.url} AND is_gap AND resolved_at IS NULL`;
      if (m) {
        await sql`UPDATE coverage_checks SET resolved_at = now() WHERE expected_url = ${e.url} AND is_gap AND resolved_at IS NULL`;
      } else if (!open.length) {
        await sql`INSERT INTO coverage_checks (reference_source, expected_label, expected_url, is_gap) VALUES (${s.id}, ${e.text}, ${e.url}, true)`;
        gaps++;
      }
    }
  }
  return { sources: sources.length, newGaps: gaps };
}
