/**
 * Imports videos (YouTube Data API) and social posts (Bluesky) into `items`.
 * Runs from the workers every 10 minutes, and when someone opens Videos or Social
 * with stale data (so it also works without Redis).
 */
import { db } from '../db';
import { isAboutSnooker, mentionsIndia, toSummary } from '../news/parse';
import { LANG_CODES } from '../i18n';
import { BLUESKY, CHANNELS, type Group } from './accounts';
import { authorFeed } from './bluesky';
import { videoCategory } from './classify';
import { latestUploads, liveSearch, videoDetails, youtubeKey, type YtVideo } from './youtube';

export const MEDIA_REFRESH_MINUTES = 10;
const LIVE_SEARCH_MINUTES = 30;
const SOCIAL_MAX_AGE_DAYS = 180;

interface SourceRow { id: string; slug: string; active: boolean; last_fetch_at: Date | null }

async function ensureSource(s: { slug: string; name: string; kind: 'video_channel' | 'social_account'; platform: string;
  homepage: string; handle: string; region: string }): Promise<SourceRow> {
  const sql = db();
  // DO NOTHING: never override what staff set in the admin panel (e.g. switched off).
  await sql`
    INSERT INTO sources (slug, name, kind, platform, homepage_url, platform_handle, region, active, poll_minutes)
    VALUES (${s.slug}, ${s.name}, ${s.kind}::source_kind_t, ${s.platform}::platform_t, ${s.homepage}, ${s.handle},
            ${s.region}::region_t, true, ${MEDIA_REFRESH_MINUTES})
    ON CONFLICT (slug) DO NOTHING`;
  const [row] = await sql<SourceRow[]>`SELECT id, slug, active, last_fetch_at FROM sources WHERE slug = ${s.slug}`;
  return row;
}

const lang = (code: string | null) => (code && (LANG_CODES as readonly string[]).includes(code) ? code : code ? 'other' : 'en');

interface MediaRow {
  sourceId: string; type: 'video' | 'social_post'; platform: string; externalId: string; url: string; title: string;
  summary: string | null; language: string; publishedAt: Date | null; region: 'india' | 'global'; image: string | null;
  embed: Record<string, unknown>;
}

/** Insert, or refresh what changes over time (live state, views, likes). Returns true when new. */
export async function upsertMedia(m: MediaRow, retry = true): Promise<boolean> {
  try {
    return await insertMedia(m);
  } catch (e) {
    // Two channels saving the same video at the same moment: the second hits the link's unique key. Once more updates it.
    if (retry && (e as { code?: string }).code === '23505') return upsertMedia(m, false);
    if ((e as { code?: string }).code === '23505') return false;
    throw e;
  }
}

async function insertMedia(m: MediaRow): Promise<boolean> {
  const [row] = await db()<{ inserted: boolean }[]>`
    INSERT INTO items (source_id, type, platform, external_id, url, canonical_url, title_original, summary_original, summary_method,
                       language, published_at, region, image_url, embed, status)
    VALUES (${m.sourceId}, ${m.type}::item_type_t, ${m.platform}::platform_t, ${m.externalId}, ${m.url}, ${m.url},
            ${m.title.slice(0, 500)}, ${m.summary}, ${m.summary ? 'feed_description' : null}, ${m.language}::lang_t,
            ${m.publishedAt}, ${m.region}::region_t, ${m.image}, ${db().json(m.embed as never)}, 'visible')
    ON CONFLICT (platform, external_id) DO UPDATE
       SET title_original = EXCLUDED.title_original, image_url = coalesce(EXCLUDED.image_url, items.image_url),
           embed = items.embed || EXCLUDED.embed, last_checked_at = now()
    RETURNING (xmax = 0) AS inserted`;
  return row?.inserted ?? false;
}

function videoRow(v: YtVideo, sourceId: string, region: 'india' | 'global', group: Group | 'community'): MediaRow {
  const category = videoCategory({ title: v.title, seconds: v.seconds, live: v.live, group });
  const words = `${v.title} ${v.description.slice(0, 400)}`;
  return {
    sourceId, type: 'video', platform: 'youtube', externalId: v.id,
    url: category === 'shorts' ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`,
    title: v.title, summary: toSummary(v.description.replace(/\n/g, ' ')), language: lang(v.language),
    publishedAt: v.liveSince ? new Date(v.liveSince) : v.publishedAt,
    region: region === 'india' || mentionsIndia(words) ? 'india' : 'global', image: v.thumbnail,
    embed: { videoId: v.id, category, group, seconds: v.seconds, live: v.live, startsAt: v.startsAt, views: v.views,
             watching: v.watching, channel: v.channelTitle, channelId: v.channelId },
  };
}

async function importVideos(results: Record<string, number | string>) {
  if (!youtubeKey()) { results.youtube = 'no YOUTUBE_API_KEY set'; return; }
  const sql = db();
  const known = new Set((await sql<{ id: string }[]>`SELECT external_id AS id FROM items WHERE platform = 'youtube' AND type = 'video'`).map((r) => r.id));

  for (const ch of CHANNELS) {
    const src = await ensureSource({ slug: ch.slug, name: ch.name, kind: 'video_channel', platform: 'youtube',
      homepage: `https://www.youtube.com/channel/${ch.channelId}`, handle: ch.channelId, region: ch.region });
    if (!src.active) continue;
    const ids = await latestUploads(ch.channelId, src.id);
    if (!ids) { results[ch.slug] = 'failed'; continue; }
    let added = 0;
    for (const v of await videoDetails(ids.filter((id) => !known.has(id)))) {
      if (ch.mixed && !isAboutSnooker(`${v.title} ${v.description.slice(0, 400)}`)) continue;
      if (await upsertMedia(videoRow(v, src.id, ch.region, ch.group))) added++;
    }
    results[ch.slug] = added;
  }

  // Anyone streaming snooker right now, on any channel.
  const search = await ensureSource({ slug: 'yt-live-search', name: 'YouTube live streams', kind: 'video_channel', platform: 'youtube',
    homepage: 'https://www.youtube.com/results?search_query=snooker&sp=EgJAAQ%253D%253D', handle: 'search:snooker live', region: 'global' });
  if (search.active && (!search.last_fetch_at || Date.now() - search.last_fetch_at.getTime() > LIVE_SEARCH_MINUTES * 60_000)) {
    const ids = await liveSearch(search.id);
    let added = 0;
    for (const v of await videoDetails((ids ?? []).filter((id) => !known.has(id)))) {
      if (v.live === 'none' || !isAboutSnooker(`${v.title} ${v.description.slice(0, 400)}`)) continue;
      if (await upsertMedia(videoRow(v, search.id, 'global', 'community'))) added++;
    }
    results['yt-live-search'] = ids ? added : 'failed';
  }

  // Streams that were live or scheduled: update their state (live → finished, upcoming → live).
  const watch = await sql<{ id: string }[]>`
    SELECT external_id AS id FROM items WHERE platform = 'youtube' AND embed->>'live' IN ('live', 'upcoming')`;
  for (const v of await videoDetails(watch.map((w) => w.id))) {
    const category = videoCategory({ title: v.title, seconds: v.seconds, live: v.live });
    await sql`UPDATE items SET embed = embed || ${sql.json({ live: v.live, watching: v.watching, views: v.views, seconds: v.seconds, category })},
              published_at = coalesce(${v.liveSince}::timestamptz, published_at), last_checked_at = now()
              WHERE platform = 'youtube' AND external_id = ${v.id}`;
  }
  // A stream deleted or made private after it ended disappears from the API: stop calling it live.
  await sql`UPDATE items SET embed = embed || '{"live":"none"}' WHERE platform = 'youtube' AND embed->>'live' IN ('live','upcoming')
            AND last_checked_at < now() - interval '1 hour'`;
}

async function importSocial(results: Record<string, number | string>) {
  const oldest = Date.now() - SOCIAL_MAX_AGE_DAYS * 86_400_000;
  await Promise.all(BLUESKY.map(async (acc) => {
    const src = await ensureSource({ slug: acc.slug, name: acc.name, kind: 'social_account', platform: 'bluesky',
      homepage: `https://bsky.app/profile/${acc.handle}`, handle: acc.handle, region: acc.region });
    if (!src.active) return;
    const posts = await authorFeed(acc.handle, src.id);
    if (!posts) { results[acc.slug] = 'failed'; return; }
    let added = 0;
    for (const p of posts) {
      if (p.createdAt && p.createdAt.getTime() < oldest) continue;
      const words = `${p.text} ${p.link?.title ?? ''} ${p.link?.description ?? ''}`;
      if (acc.mixed && !isAboutSnooker(words)) continue;
      const firstLine = p.text.split('\n').find((l) => l.trim())?.trim();
      const isNew = await upsertMedia({
        sourceId: src.id, type: 'social_post', platform: 'bluesky', externalId: p.id, url: p.url,
        title: firstLine ? firstLine.slice(0, 200) : `Post by ${p.author.name}`, summary: null, language: lang(p.language),
        publishedAt: p.createdAt, region: acc.region === 'india' || mentionsIndia(words) ? 'india' : 'global',
        image: p.images[0]?.thumb ?? p.link?.thumb ?? p.videoThumb,
        embed: { group: acc.group, text: p.text, author: p.author, images: p.images, link: p.link, videoThumb: p.videoThumb,
                 likes: p.likes, reposts: p.reposts, replies: p.replies },
      });
      if (isNew) added++;
    }
    results[acc.slug] = added;
  }));
}

export async function ingestMedia() {
  const results: Record<string, number | string> = {};
  await Promise.all([
    importVideos(results).catch((e) => { results.youtube = (e as Error).message; console.error('video import failed:', e); }),
    importSocial(results).catch((e) => { results.bluesky = (e as Error).message; console.error('social import failed:', e); }),
  ]);
  return results;
}

const g = globalThis as unknown as { __mediaRun?: Promise<unknown> | null; __mediaAt?: number };

/** Starts an import unless one is already running in this process. */
export function refreshMedia(): Promise<unknown> {
  g.__mediaAt = Date.now();
  g.__mediaRun ??= ingestMedia().catch((e) => console.error('media refresh failed:', e)).finally(() => { g.__mediaRun = null; });
  return g.__mediaRun;
}

export async function mediaIsStale(): Promise<boolean> {
  const limit = MEDIA_REFRESH_MINUTES * 60_000;
  if (g.__mediaAt && Date.now() - g.__mediaAt < limit) return false;
  const [{ at }] = await db()<{ at: Date | null }[]>`
    SELECT max(last_fetch_at) AS at FROM sources WHERE slug = ANY(${[...CHANNELS, ...BLUESKY].map((a) => a.slug)})`;
  return !at || Date.now() - at.getTime() > limit;
}
