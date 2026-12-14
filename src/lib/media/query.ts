import { db } from '../db';
import { ORGS, type Org } from '../news/orgs';
import { VIDEO_CATEGORIES, type VideoCategory } from './classify';

export interface MediaItem {
  id: string;
  type: 'video' | 'social_post';
  platform: string;
  title: string;
  summary: string | null;
  image: string | null;
  url: string;
  region: 'india' | 'global';
  language: string;
  publishedAt: Date | null;
  source: string;
  sourceUrl: string;
  embed: Record<string, unknown>;
}

export const isVideoCategory = (x: unknown): x is Exclude<VideoCategory, 'other'> =>
  typeof x === 'string' && (VIDEO_CATEGORIES as readonly string[]).includes(x);

export const SOCIAL_GROUPS = ['players', 'official', 'media', 'clips'] as const;
export type SocialGroup = (typeof SOCIAL_GROUPS)[number];
export const isSocialGroup = (x: unknown): x is SocialGroup => typeof x === 'string' && (SOCIAL_GROUPS as readonly string[]).includes(x);

export const SOCIAL_PLATFORMS = ['bluesky', 'instagram', 'x', 'facebook', 'tiktok', 'youtube'] as const;
export const isSocialPlatform = (x: unknown): x is (typeof SOCIAL_PLATFORMS)[number] =>
  typeof x === 'string' && (SOCIAL_PLATFORMS as readonly string[]).includes(x);

interface Filter { org?: Org; region?: 'india' | 'global'; limit?: number; offset?: number }

function orgClause(org?: Org) {
  const sql = db();
  if (!org) return sql``;
  const o = ORGS[org];
  return sql`AND (s.slug = ANY(${o.sources}) OR concat_ws(' ', i.title_original, i.summary_original, i.embed->>'text') ~* ${o.pattern})`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fragment = any; // a postgres.js sql`` fragment

async function run(where: Fragment, f: Filter, order: Fragment = db()`i.published_at DESC NULLS LAST, i.id`) {
  const sql = db();
  const [items, [{ total }]] = await Promise.all([
    sql<MediaItem[]>`
      SELECT i.id, i.type, i.platform, i.title_original AS title, i.summary_original AS summary, i.image_url AS image, i.url,
             i.region, i.language, i.published_at AS "publishedAt", s.name AS source, s.homepage_url AS "sourceUrl", i.embed
        FROM items i JOIN sources s ON s.id = i.source_id
       WHERE ${where}
       ORDER BY ${order}
       LIMIT ${f.limit ?? 24} OFFSET ${f.offset ?? 0}`,
    sql<{ total: number }[]>`SELECT count(*)::int AS total FROM items i JOIN sources s ON s.id = i.source_id WHERE ${where}`,
  ]);
  return { items: [...items], total };
}

/** Videos. Without a category, Shorts are left out (they have their own tab). */
export function listVideos(f: Filter & { category?: Exclude<VideoCategory, 'other'>; liveNow?: boolean } = {}) {
  const sql = db();
  const where = sql`
    i.status = 'visible' AND s.active AND i.type = 'video'
    ${f.liveNow ? sql`AND i.embed->>'live' = 'live'`
      : f.category ? sql`AND i.embed->>'category' = ${f.category}` : sql`AND i.embed->>'category' <> 'shorts'`}
    ${f.region ? sql`AND i.region = ${f.region}::region_t` : sql``}
    ${orgClause(f.org)}`;
  // Live first (most watched first), then newest.
  return run(where, f, f.category === 'live' || f.liveNow
    ? sql`(i.embed->>'live' = 'live') DESC, coalesce((i.embed->>'watching')::int, 0) DESC, i.published_at DESC NULLS LAST, i.id`
    : undefined);
}

/** Social posts, plus Shorts from the channels (shown as "Clips"). */
export function listSocial(f: Filter & { group?: SocialGroup; platform?: string } = {}) {
  const sql = db();
  const posts = sql`(i.type = 'social_post' OR (i.type = 'video' AND i.embed->>'category' = 'shorts'))`;
  const where = sql`
    i.status = 'visible' AND s.active AND ${posts}
    ${f.group === 'clips' ? sql`AND i.type = 'video'` : f.group ? sql`AND i.embed->>'group' = ${f.group}` : sql``}
    ${f.platform ? sql`AND i.platform = ${f.platform}::platform_t` : sql``}
    ${f.region ? sql`AND i.region = ${f.region}::region_t` : sql``}
    ${orgClause(f.org)}`;
  return run(where, f);
}

/** Platforms that currently have social posts, for the platform filter. */
export async function socialPlatforms(): Promise<string[]> {
  const rows = await db()<{ platform: string }[]>`
    SELECT DISTINCT i.platform FROM items i JOIN sources s ON s.id = i.source_id
     WHERE i.status = 'visible' AND s.active AND (i.type = 'social_post' OR (i.type = 'video' AND i.embed->>'category' = 'shorts'))`;
  return rows.map((r) => r.platform);
}

/**
 * Trending: engagement per hour, measured when the item was last checked (counts are a
 * snapshot from that moment). Videos use views; posts use likes, reposts and replies,
 * and Shorts in the social feed use views. Only recent items with some engagement count.
 */
const hoursAtCheck = () => db()`greatest(extract(epoch FROM coalesce(i.last_checked_at, i.fetched_at) - i.published_at) / 3600, 1)`;

export function trendingVideos(f: Filter & { category?: Exclude<VideoCategory, 'other'> } = {}, days = 14) {
  const sql = db();
  const where = sql`
    i.status = 'visible' AND s.active AND i.type = 'video' AND coalesce(i.embed->>'live', 'none') = 'none'
    AND i.published_at > now() - make_interval(days => ${days}) AND coalesce((i.embed->>'views')::bigint, 0) > 0
    ${f.category ? sql`AND i.embed->>'category' = ${f.category}` : sql`AND i.embed->>'category' <> 'shorts'`}
    ${f.region ? sql`AND i.region = ${f.region}::region_t` : sql``}
    ${orgClause(f.org)}`;
  return run(where, { ...f, offset: 0 }, sql`(i.embed->>'views')::bigint / ${hoursAtCheck()} DESC, i.id`);
}

export function trendingSocial(f: Filter & { group?: SocialGroup; platform?: string } = {}, days = 7) {
  const sql = db();
  const n = (k: string) => sql`coalesce((i.embed->>${k})::bigint, 0)`;
  const score = sql`(CASE WHEN i.type = 'video' THEN ${n('views')} / 50.0
                          ELSE ${n('likes')} + 2 * ${n('reposts')} + ${n('replies')} END)`;
  const where = sql`
    i.status = 'visible' AND s.active AND (i.type = 'social_post' OR (i.type = 'video' AND i.embed->>'category' = 'shorts'))
    AND i.published_at > now() - make_interval(days => ${days}) AND ${score} > 0
    ${f.group === 'clips' ? sql`AND i.type = 'video'` : f.group ? sql`AND i.embed->>'group' = ${f.group}` : sql``}
    ${f.platform ? sql`AND i.platform = ${f.platform}::platform_t` : sql``}
    ${f.region ? sql`AND i.region = ${f.region}::region_t` : sql``}
    ${orgClause(f.org)}`;
  return run(where, { ...f, offset: 0 }, sql`${score} / ${hoursAtCheck()} DESC, i.id`);
}
