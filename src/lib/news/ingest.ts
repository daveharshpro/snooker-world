/**
 * Reads every news feed and stores new stories in `items`.
 * Runs from the workers every 5 minutes, and on demand when someone opens the
 * News page with stale data (so it also works without Redis).
 */
import { db } from '../db';
import { politeFetch, canonicalUrl } from '../../../workers/fetcher';
import { FEEDS, type Feed } from './feeds';
import { categorise, isAboutSnooker, mentionsIndia, parseGdelt, parseRss, parseWordpress, safeUrl, toSummary, type RawStory } from './parse';

const MAX_AGE_DAYS = 180;
const IMAGE_LOOKUPS_PER_RUN = 30;
export const REFRESH_MINUTES = 5;

interface SourceRow { id: string; slug: string; active: boolean }

async function ensureSource(s: { slug: string; name: string; kind: string; homepage: string; region: string; feedUrl?: string }): Promise<SourceRow> {
  const sql = db();
  // DO NOTHING: never override what staff set in the admin panel (e.g. switched off).
  await sql`
    INSERT INTO sources (slug, name, kind, homepage_url, feed_url, region, active, poll_minutes)
    VALUES (${s.slug}, ${s.name}, ${s.kind}::source_kind_t, ${s.homepage}, ${s.feedUrl ?? null}, ${s.region}::region_t, true, ${REFRESH_MINUTES})
    ON CONFLICT (slug) DO NOTHING`;
  const [row] = await sql<SourceRow[]>`SELECT id, slug, active FROM sources WHERE slug = ${s.slug}`;
  return row;
}

/** The publisher of a GDELT story: an existing source on the same domain, or a new one. */
async function publisherFor(domain: string, country: string | undefined): Promise<SourceRow> {
  const [known] = await db()<SourceRow[]>`
    SELECT id, slug, active FROM sources
     WHERE regexp_replace(homepage_url, '^https?://(www\\.)?([^/]+).*$', '\\2') = ${domain}
     ORDER BY is_official DESC LIMIT 1`;
  if (known) return known;
  return ensureSource({
    slug: `web-${domain.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`, name: domain, kind: 'news_outlet',
    homepage: `https://${domain}`, region: country === 'India' ? 'india' : 'global',
  });
}

function cleanLink(url: string): string {
  const u = new URL(url);
  for (const k of [...u.searchParams.keys()]) if (/^at_(medium|campaign)$/.test(k)) u.searchParams.delete(k);
  return canonicalUrl(u.toString());
}

async function store(story: RawStory, sourceId: string, region: 'india' | 'global'): Promise<string | null> {
  const sql = db();
  const canon = cleanLink(story.url);
  // The same story syndicated under another URL has a near-identical headline.
  const dup = await sql`
    SELECT 1 FROM items
     WHERE type <> 'official_notice'
       AND similarity(title_original, ${story.title}) > 0.75
       AND coalesce(published_at, fetched_at) BETWEEN ${story.publishedAt ?? new Date()}::timestamptz - interval '4 days'
                                                  AND ${story.publishedAt ?? new Date()}::timestamptz + interval '4 days'
     LIMIT 1`;
  if (dup.length) return null;
  const [row] = await sql<{ id: string }[]>`
    INSERT INTO items (source_id, type, platform, url, canonical_url, title_original, summary_original, summary_method,
                       language, published_at, region, image_url, status)
    VALUES (${sourceId}, ${categorise(story.title)}::item_type_t, 'rss', ${canon}, ${canon}, ${story.title},
            ${story.summary}, ${story.summary ? 'feed_description' : null}, 'en', ${story.publishedAt},
            ${region}::region_t, ${story.image}, 'visible')
    ON CONFLICT DO NOTHING RETURNING id`;
  return row?.id ?? null;
}

/** For stories whose feed had no picture or summary, read the article page's share tags. */
async function fillFromPage(id: string, url: string) {
  const res = await politeFetch(url, null, 1);
  if (!res.ok) return;
  const meta = (name: string) => {
    for (const [tag] of res.text.matchAll(/<meta\b[^>]*>/gi)) {
      if (new RegExp(`(property|name)=["']${name}["']`, 'i').test(tag)) return /content=("([^"]*)"|'([^']*)')/i.exec(tag)?.slice(2).find(Boolean) ?? null;
    }
    return null;
  };
  const image = safeUrl(meta('og:image'), true);
  const summary = toSummary(meta('og:description') ?? '');
  await db()`
    UPDATE items SET image_url = coalesce(image_url, ${image}),
           summary_original = coalesce(summary_original, ${summary}),
           summary_method = coalesce(summary_method, ${summary ? 'feed_description' : null})
     WHERE id = ${id}`;
}

async function readFeed(feed: Feed, missing: { id: string; url: string }[]): Promise<number> {
  const source = await ensureSource({ ...feed, feedUrl: feed.official ? undefined : feed.url });
  // Official sources stay off until a staff member has checked them.
  if (!source.active) return 0;
  // Official sources also have a registration poll schedule, which this must not reset.
  // GDELT is slow (often 20s+) and allows one request per 5 seconds, so: one patient try.
  const gdelt = feed.format === 'gdelt';
  const res = await politeFetch(feed.url, feed.official ? null : source.id, gdelt ? 1 : 2, gdelt ? 60_000 : 20_000);
  if (!res.ok) return 0;

  const oldest = Date.now() - (feed.maxAgeDays ?? MAX_AGE_DAYS) * 86_400_000;
  const parse = { rss: parseRss, gdelt: parseGdelt, wordpress: parseWordpress }[feed.format ?? 'rss'];
  let added = 0;
  for (const story of parse(res.text)) {
    if (story.publishedAt && (story.publishedAt.getTime() < oldest || story.publishedAt.getTime() > Date.now() + 86_400_000)) continue;
    const words = `${story.title} ${story.summary ?? ''}`;
    // GDELT has no summaries; its article addresses often name the sport when the headline doesn't.
    if (!feed.snookerOnly && !isAboutSnooker(gdelt ? `${story.title} ${story.url}` : words)) continue;

    const publisher = story.domain ? await publisherFor(story.domain, story.country) : source;
    if (!publisher.active) continue;
    const indian = mentionsIndia(words) || (story.domain ? story.country === 'India' : feed.region === 'india');
    const id = await store(story, publisher.id, indian ? 'india' : 'global');
    if (!id) continue;
    added++;
    if (!story.image || !story.summary) missing.push({ id, url: story.url });
  }
  return added;
}

export async function ingestNews() {
  const missing: { id: string; url: string }[] = [];
  const results: Record<string, number | string> = {};
  // Publisher feeds first, GDELT last, so a story is credited to the publisher's richer feed.
  const run = async (feed: Feed) => {
    try {
      const added = await readFeed(feed, missing); // a publisher can have several feeds
      results[feed.slug] = Number(results[feed.slug] ?? 0) + added;
    }
    catch (e) { results[feed.slug] = (e as Error).message; console.error('news feed failed:', feed.slug, e); }
  };
  await Promise.all(FEEDS.filter((f) => f.format !== 'gdelt').map(run));
  for (const f of FEEDS.filter((f) => f.format === 'gdelt')) await run(f);

  const queue = missing.slice(0, IMAGE_LOOKUPS_PER_RUN);
  for (let i = 0; i < queue.length; i += 5) {
    await Promise.all(queue.slice(i, i + 5).map((m) => fillFromPage(m.id, m.url).catch(() => {})));
  }
  return results;
}

const g = globalThis as unknown as { __newsRun?: Promise<unknown> | null; __newsAt?: number };

/** Starts an ingest unless one is already running in this process. */
export function refreshNews(): Promise<unknown> {
  g.__newsAt = Date.now();
  g.__newsRun ??= ingestNews()
    .catch((e) => console.error('news refresh failed:', e))
    .finally(() => { g.__newsRun = null; });
  return g.__newsRun;
}

export async function newsIsStale(): Promise<boolean> {
  const limit = REFRESH_MINUTES * 60_000;
  if (g.__newsAt && Date.now() - g.__newsAt < limit) return false;
  const [{ at }] = await db()<{ at: Date | null }[]>`
    SELECT max(last_fetch_at) AS at FROM sources WHERE slug = ANY(${FEEDS.filter((f) => !f.official).map((f) => f.slug)})`;
  return !at || Date.now() - at.getTime() > limit;
}
