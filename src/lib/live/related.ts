import 'server-only';
import { db } from '../db';

/** A news story, video or social post linked to a tournament card on the Live scores page. */
export interface RelatedItem {
  id: string;
  kind: 'news' | 'video' | 'social';
  platform: string;
  title: string;
  url: string;
  source: string;
  publishedAt: Date | null;
  /** Live streams only: 'live' while on air, 'upcoming' when scheduled. */
  live: 'live' | 'upcoming' | null;
  startsAt: Date | null;
  watching: number | null;
}

export interface Related {
  streams: RelatedItem[];   // on air now, then scheduled, soonest first
  items: RelatedItem[];     // newest first, streams left out
  counts: { news: number; video: number; social: number };
}

export interface CardKey {
  id: string;
  name: string;
  starts_on: string | null;
  ends_on: string | null;
  terms?: string[] | null;
}

const DAY = 86_400_000;
/** Stories from two weeks before the start count (draws, previews, entry lists). */
const BEFORE_DAYS = 14;
/** And for three days after the end (reports, highlights). */
const AFTER_DAYS = 3;

/** Lower case, letters and digits only, "championships" → "championship", "&" kept as "and". */
export function normalise(s: string): string {
  return ` ${s.toLowerCase().replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\bchampionships\b/g, 'championship').replace(/\s+/g, ' ').trim()} `;
}

/** The phrases a tournament is known by: its name without years, seasons or ordinals, plus its extra terms. */
export function phrasesFor(c: CardKey): string[] {
  const base = c.name
    .replace(/\b(19|20)\d\d(\s*[/–-]\s*\d{2,4})?\b/g, ' ')      // 2026, 2026/27, 2026-27
    .replace(/\b\d+(st|nd|rd|th)\b/gi, ' ')                    // 30th
    .replace(/\(.*?\)/g, ' ');
  const out = new Set<string>();
  const name = normalise(base).trim().replace(/^the /, '');
  // One short word ("open") would match too much; require two words or one long one.
  if (name.split(' ').length >= 2 || name.length >= 7) out.add(name);
  // Extra terms are chosen by hand, so short ones are allowed.
  for (const p of c.terms ?? []) { const n = normalise(p).trim(); if (n.length >= 4) out.add(n); }
  return [...out];
}

function windowOf(c: CardKey): [number, number] | null {
  if (!c.starts_on) return null;
  const start = Date.parse(`${c.starts_on}T00:00:00Z`);
  const end = c.ends_on ? Date.parse(`${c.ends_on}T23:59:59Z`) : start + 7 * DAY;
  return [start - BEFORE_DAYS * DAY, end + AFTER_DAYS * DAY];
}

interface Row {
  id: string; type: string; platform: string; title: string; url: string; source: string;
  published_at: Date | null; text: string; live: string | null; starts_at: string | null; watching: number | null; category: string | null;
}

/**
 * News, videos and posts that mention each tournament, published around its dates.
 * An item that names two tournaments goes to the one whose name it matches most fully,
 * so "German Masters" doesn't also land on "Masters".
 */
export async function relatedFor(cards: CardKey[], perCard = 4): Promise<Map<string, Related>> {
  const out = new Map<string, Related>();
  const keyed = cards
    .map((c) => ({ c, phrases: phrasesFor(c), win: windowOf(c) }))
    .filter((k): k is { c: CardKey; phrases: string[]; win: [number, number] } => k.win !== null && k.phrases.length > 0);
  if (keyed.length === 0) return out;

  const from = new Date(Math.min(...keyed.map((k) => k.win[0])));
  const rows = await db()<Row[]>`
    SELECT i.id, i.type::text AS type, i.platform::text AS platform, i.title_original AS title, i.url, s.name AS source,
           i.published_at, concat_ws(' ', i.title_original, i.summary_original, i.embed->>'text') AS text,
           i.embed->>'live' AS live, i.embed->>'startsAt' AS starts_at,
           NULLIF(i.embed->>'watching', '')::int AS watching, i.embed->>'category' AS category
      FROM items i JOIN sources s ON s.id = i.source_id
     WHERE i.status = 'visible' AND s.active
       AND i.type IN ('news','result','opinion','transfer_ranking','official_notice','video','social_post')
       AND (i.published_at >= ${from} OR i.embed->>'live' IN ('live','upcoming'))
     ORDER BY i.published_at DESC NULLS LAST
     LIMIT 3000`;

  const now = Date.now();
  const buckets = new Map<string, RelatedItem[]>();
  for (const r of rows) {
    const live = r.live === 'live' || r.live === 'upcoming' ? r.live : null;
    const startsAt = r.starts_at ? new Date(r.starts_at) : null;
    // A scheduled stream counts on the day it is due; everything else on its publish date.
    const at = live === 'upcoming' && startsAt ? +startsAt : live === 'live' ? now : r.published_at ? +r.published_at : NaN;
    if (Number.isNaN(at)) continue;
    // A stream scheduled long ago that never started is stale.
    if (live === 'upcoming' && startsAt && +startsAt < now - DAY) continue;
    const text = normalise(r.text);

    let best = 0;
    let hits: string[] = [];
    for (const k of keyed) {
      if (at < k.win[0] || at > k.win[1]) continue;
      const len = Math.max(0, ...k.phrases.filter((p) => text.includes(` ${p} `)).map((p) => p.length));
      if (len === 0) continue;
      if (len > best) { best = len; hits = [k.c.id]; } else if (len === best) hits.push(k.c.id);
    }
    if (hits.length === 0) continue;

    const kind: RelatedItem['kind'] = r.type === 'video' ? (r.category === 'shorts' ? 'social' : 'video') : r.type === 'social_post' ? 'social' : 'news';
    const item: RelatedItem = {
      id: r.id, kind, platform: r.platform, title: r.title, url: r.url, source: r.source,
      publishedAt: r.published_at, live: live === 'upcoming' && startsAt && +startsAt < now - 6 * 3600_000 ? null : live,
      startsAt, watching: r.watching,
    };
    for (const id of hits) (buckets.get(id) ?? buckets.set(id, []).get(id)!).push(item);
  }

  for (const [id, list] of buckets) {
    const streams = list
      .filter((x) => x.live)
      .sort((a, b) => (a.live === b.live ? +(a.startsAt ?? 0) - +(b.startsAt ?? 0) : a.live === 'live' ? -1 : 1))
      .slice(0, 3);
    const rest = list.filter((x) => !x.live);
    // Newest of each kind first (a story, a video, a post), then the newest of the rest.
    const picked: RelatedItem[] = [];
    for (const k of ['news', 'video', 'social'] as const) { const x = rest.find((y) => y.kind === k); if (x) picked.push(x); }
    for (const x of rest) { if (picked.length >= perCard) break; if (!picked.includes(x)) picked.push(x); }
    picked.sort((a, b) => +(b.publishedAt ?? 0) - +(a.publishedAt ?? 0));
    out.set(id, {
      streams,
      items: picked.slice(0, perCard),
      counts: {
        news: rest.filter((x) => x.kind === 'news').length,
        video: rest.filter((x) => x.kind === 'video').length,
        social: rest.filter((x) => x.kind === 'social').length,
      },
    });
  }
  return out;
}
