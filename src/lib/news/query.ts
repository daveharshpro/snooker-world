import { db } from '../db';
import { ORGS, type Org } from './orgs';
import type { NewsType } from './parse';

export interface NewsItem {
  id: string;
  title: string;
  summary: string | null;
  image: string | null;
  url: string;
  category: NewsType;
  region: 'india' | 'global';
  language: string;
  publishedAt: Date | null;
  source: string;
  sourceUrl: string;
}

/** URL names for the categories (the database calls rankings "transfer_ranking"). */
export const CATEGORIES = { news: 'news', results: 'result', rankings: 'transfer_ranking', opinion: 'opinion' } as const;
export type Category = keyof typeof CATEGORIES;
export const isCategory = (x: unknown): x is Category => typeof x === 'string' && Object.hasOwn(CATEGORIES, x);

/** Date filter: a recent period, or a calendar year such as "2025". Dates are Indian time. */
export const PERIODS = ['today', 'week', 'month'] as const;
export const isWhen = (x: unknown): x is string =>
  typeof x === 'string' && ((PERIODS as readonly string[]).includes(x) || /^20\d\d$/.test(x));

export interface NewsFilter { category?: Category; region?: 'india' | 'global'; org?: Org; when?: string; days?: number; limit?: number; offset?: number }

function published(when: string) {
  const sql = db();
  if (when === 'today') return sql`AND (i.published_at AT TIME ZONE 'Asia/Kolkata')::date = (now() AT TIME ZONE 'Asia/Kolkata')::date`;
  if (when === 'week') return sql`AND i.published_at > now() - interval '7 days'`;
  if (when === 'month') return sql`AND i.published_at > now() - interval '1 month'`;
  return sql`AND extract(year FROM i.published_at AT TIME ZONE 'Asia/Kolkata') = ${Number(when)}`;
}

/** The WHERE clause shared by the story list, its count and the list of years. */
function matching(f: NewsFilter) {
  const sql = db();
  const org = f.org ? ORGS[f.org] : null;
  return sql`
    i.status = 'visible' AND s.active AND i.type IN ('news','result','transfer_ranking','opinion')
    ${f.category ? sql`AND i.type = ${CATEGORIES[f.category]}::item_type_t` : sql``}
    ${f.region ? sql`AND i.region = ${f.region}::region_t` : sql``}
    ${f.when ? published(f.when) : sql``}
    ${f.days ? sql`AND i.published_at > now() - make_interval(days => ${f.days})` : sql``}
    ${org ? sql`AND (s.slug = ANY(${org.sources}) OR concat_ws(' ', i.title_original, i.summary_original) ~* ${org.pattern})` : sql``}`;
}

export async function listNews(f: NewsFilter = {}): Promise<{ items: NewsItem[]; total: number }> {
  const sql = db();
  const where = matching(f);
  const [items, [{ total }]] = await Promise.all([
    sql<NewsItem[]>`
      SELECT i.id, i.title_original AS title, i.summary_original AS summary, i.image_url AS image, i.url,
             i.type AS category, i.region, i.language, i.published_at AS "publishedAt",
             s.name AS source, s.homepage_url AS "sourceUrl"
        FROM items i JOIN sources s ON s.id = i.source_id
       WHERE ${where}
       ORDER BY i.published_at DESC NULLS LAST, i.id
       LIMIT ${f.limit ?? 24} OFFSET ${f.offset ?? 0}`,
    sql<{ total: number }[]>`SELECT count(*)::int AS total FROM items i JOIN sources s ON s.id = i.source_id WHERE ${where}`,
  ]);
  return { items: [...items], total };
}

/** The years that have stories, newest first. */
export async function newsYears(org?: Org): Promise<string[]> {
  const rows = await db()<{ year: string }[]>`
    SELECT DISTINCT extract(year FROM i.published_at AT TIME ZONE 'Asia/Kolkata')::text AS year
      FROM items i JOIN sources s ON s.id = i.source_id
     WHERE ${matching({ org })} AND i.published_at IS NOT NULL
     ORDER BY year DESC`;
  return rows.map((r) => r.year);
}
