import { db } from './db';
import type { Lang } from './i18n';
import { ORGS, type Org } from './news/orgs';

/** Groups of event levels for the Registration tabs, biggest first. */
export const TIERS = {
  professional: ['professional_tour', 'q_school'],
  international: ['world', 'asian'],
  national: ['national'],
  open: ['amateur_open', 'other'],
  state: ['state', 'district'],
} as const;
export type Tier = keyof typeof TIERS;
export const isTier = (x: unknown): x is Tier => typeof x === 'string' && Object.hasOwn(TIERS, x);
export const tierOf = (level: string): Tier =>
  (Object.keys(TIERS) as Tier[]).find((k) => (TIERS[k] as readonly string[]).includes(level)) ?? 'open';

export type RegStatus = 'open' | 'closing_soon' | 'closed' | 'upcoming' | 'dates_unverified';

export interface RegEntry {
  id: string;
  tournament_id: string;
  tournament_slug: string;
  tournament_name: string;          // shown text (translated if available)
  tournament_name_original: string;
  name_translated: boolean;
  name_machine: boolean;
  name_lang: string;
  level: string;
  categories: string[];
  region: 'india' | 'global';
  country_code: string | null;
  state_code: string | null;
  city: string | null;
  venue: string | null;
  starts_on: Date | null;
  ends_on: Date | null;
  organiser: string | null;
  opens_at: Date | null;
  closes_at: Date | null;
  status: RegStatus;
  entry_fee_amount: string | null;
  entry_fee_currency: string | null;
  entry_fee_inr: string | null;
  fx_as_of: Date | null;
  age_min: number | null;
  age_max: number | null;
  age_cutoff_date: Date | null;
  eligibility: string | null;
  eligibility_original: string | null;
  eligibility_lang: string | null;
  eligibility_translated: boolean;
  eligibility_machine: boolean;
  official_register_url: string | null;
  source_name: string;
  source_favicon: string | null;
  source_url: string;
  source_published_at: Date | null;
  last_checked_at: Date | null;
  verified_at: Date | null;
  verified_method: string | null;
  verify_status: 'verified' | 'changed_needs_review';
  image_url: string | null;
  event_status: string;
  announced_at: Date | null;
  read_method: string | null;
  source_official: boolean;
}

export interface RegFilters {
  region?: string; level?: string; tier?: Tier; category?: string; state?: string; status?: string; month?: string;
  includeClosed?: boolean; tournamentId?: string; ids?: string[]; limit?: number;
  /** Entries already closed whose event hasn't finished (shown in their own section). */
  closedUpcoming?: boolean;
  /** Governing body chosen with the header flags (not from the query string's filters). */
  org?: Org;
}

const LEVELS = ['district', 'state', 'national', 'asian', 'world', 'professional_tour', 'q_school', 'amateur_open', 'other'];
const CATS = ['open', 'junior', 'women', 'seniors', 'para', 'masters'];
const STATUSES = ['open', 'closing_soon', 'closed', 'upcoming', 'dates_unverified'];

/** Only accept known filter values (input sanitising for query strings). */
export function cleanFilters(sp: Record<string, string | string[] | undefined>): RegFilters {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined)) || undefined;
  const f: RegFilters = {};
  const region = one('region'); if (region === 'india' || region === 'global') f.region = region;
  const level = one('level'); if (level && LEVELS.includes(level)) f.level = level;
  const tier = one('tier'); if (isTier(tier)) f.tier = tier;
  const cat = one('category'); if (cat && CATS.includes(cat)) f.category = cat;
  const state = one('state'); if (state && /^IN-[A-Z]{2}$/.test(state)) f.state = state;
  const status = one('status'); if (status && STATUSES.includes(status)) f.status = status;
  const month = one('month'); if (month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)) f.month = month;
  return f;
}

export async function listRegistration(lang: Lang, f: RegFilters = {}): Promise<RegEntry[]> {
  const sql = db();
  const rows = await sql<RegEntry[]>`
    SELECT r.*,
           t.city,
           COALESCE(tn.text, r.tournament_name) AS tournament_name,
           r.tournament_name                    AS tournament_name_original,
           (tn.text IS NOT NULL)                AS name_translated,
           (tn.provider IS NOT NULL AND tn.provider <> 'human') AS name_machine,
           t.name_lang,
           COALESCE(te.text, r.eligibility_original) AS eligibility,
           (te.text IS NOT NULL)                AS eligibility_translated,
           (te.provider IS NOT NULL AND te.provider <> 'human') AS eligibility_machine
      FROM public_registration r
      JOIN tournaments t ON t.id = r.tournament_id
      LEFT JOIN LATERAL (
        SELECT text, provider FROM translations
         WHERE entity_type = 'tournament' AND entity_id = r.tournament_id::text AND field_name = 'name'
           AND target_lang = ${lang}::lang_t AND source_lang <> ${lang}::lang_t
           AND review_status IN ('auto','approved','corrected')
         ORDER BY created_at DESC LIMIT 1) tn ON true
      LEFT JOIN LATERAL (
        SELECT text, provider FROM translations
         WHERE entity_type = 'registration_window' AND entity_id = r.id::text AND field_name = 'eligibility'
           AND target_lang = ${lang}::lang_t AND source_lang <> ${lang}::lang_t
           AND review_status IN ('auto','approved','corrected')
         ORDER BY created_at DESC LIMIT 1) te ON true
     WHERE true
       ${f.region ? sql`AND r.region = ${f.region}::region_t` : sql``}
       ${f.level ? sql`AND r.level = ${f.level}::event_level_t` : sql``}
       ${f.tier ? sql`AND r.level::text = ANY(${TIERS[f.tier] as unknown as string[]})` : sql``}
       ${f.category ? sql`AND ${f.category}::category_t = ANY(r.categories)` : sql``}
       ${f.state ? sql`AND r.state_code = ${f.state}` : sql``}
       ${f.closedUpcoming
          ? sql`AND r.status = 'closed' AND COALESCE(r.ends_on, r.starts_on, current_date) >= current_date`
          : f.status ? sql`AND r.status = ${f.status}` : f.includeClosed ? sql`` : sql`AND r.status <> 'closed'`}
       -- On the list, a tournament shows from its announcement until entries close: not once the event
       -- has started, nor an announcement with no dates at all after two months.
       ${f.tournamentId || f.ids?.length || f.includeClosed ? sql`` : sql`
         AND (r.status = 'closed' OR r.starts_on IS NULL OR r.starts_on >= current_date)
         AND NOT (r.closes_at IS NULL AND r.starts_on IS NULL AND r.announced_at < now() - interval '60 days')
         AND r.event_status <> 'cancelled'`}
       ${f.month ? sql`AND to_char(r.closes_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM') = ${f.month}` : sql``}
       ${f.tournamentId ? sql`AND r.tournament_id = ${f.tournamentId}` : sql``}
       ${f.ids?.length ? sql`AND r.id = ANY(${f.ids}::uuid[])` : sql``}
       ${f.org ? orgClause(f.org) : sql``}
     -- Bigger events first; within a level, entries still open before closed ones, nearest deadline first.
     ORDER BY (r.region = 'india') DESC, level_rank(r.level), (r.status = 'closed'), r.closes_at ASC NULLS LAST, r.starts_on ASC NULLS LAST
     ${f.limit ? sql`LIMIT ${f.limit}` : sql``}`;
  return rows;
}

export async function getRegistrationById(lang: Lang, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = await listRegistration(lang, { ids: [id], includeClosed: true });
  return rows[0] ?? null;
}

/** Months that currently have deadlines, for the month filter. */
export async function deadlineMonths(): Promise<string[]> {
  const rows = await db()<{ m: string }[]>`
    SELECT DISTINCT to_char(closes_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM') AS m
      FROM public_registration WHERE closes_at IS NOT NULL AND status <> 'closed' ORDER BY m`;
  return rows.map((r) => r.m);
}

export async function statesInUse(): Promise<string[]> {
  const rows = await db()<{ s: string }[]>`
    SELECT DISTINCT state_code AS s FROM public_registration WHERE state_code IS NOT NULL ORDER BY s`;
  return rows.map((r) => r.s);
}

/** News items linked to a tournament (filled by the News phase; empty until then). */
export async function relatedNews(tournamentId: string, limit = 5) {
  return db()<{ title_original: string; url: string; source: string; published_at: Date | null; language: string }[]>`
    SELECT i.title_original, i.url, s.name AS source, i.published_at, i.language
      FROM item_tournaments it JOIN items i ON i.id = it.item_id JOIN sources s ON s.id = i.source_id
     WHERE it.tournament_id = ${tournamentId} AND i.status = 'visible'
     ORDER BY i.published_at DESC NULLS LAST LIMIT ${limit}`;
}

export async function getTournament(lang: Lang, slug: string) {
  const rows = await db()<{
    id: string; slug: string; name: string; name_original: string; name_translated: boolean; name_lang: string;
    level: string; categories: string[]; region: string; country_code: string | null; state_code: string | null;
    city: string | null; venue: string | null; starts_on: Date | null; ends_on: Date | null; timezone: string;
    official_url: string | null; organiser: string | null; source_name: string | null; source_favicon: string | null;
    verified_at: Date | null; read_method: string | null; updated_at: Date; created_at: Date; announced_at: Date | null; event_status: 'scheduled' | 'postponed' | 'cancelled' | 'completed';
    auto_updated_at: Date | null; tracked_at: Date | null; image_url: string | null; source_official: boolean | null;
  }[]>`
    SELECT t.id, t.slug, COALESCE(tn.text, t.name_original) AS name, t.name_original, (tn.text IS NOT NULL) AS name_translated,
           t.name_lang, t.level, t.categories, t.region, t.country_code, t.state_code, t.city, t.venue,
           t.starts_on, t.ends_on, t.timezone, t.official_url, o.name AS organiser,
           s.name AS source_name, s.favicon_url AS source_favicon, t.verified_at, t.read_method, t.updated_at,
           t.created_at, t.announced_at, t.event_status, t.auto_updated_at, t.tracked_at, t.image_url,
           s.is_official AS source_official
      FROM tournaments t
      LEFT JOIN organisations o ON o.id = t.organiser_id
      LEFT JOIN sources s ON s.id = t.source_id
      LEFT JOIN LATERAL (
        SELECT text FROM translations
         WHERE entity_type = 'tournament' AND entity_id = t.id::text AND field_name = 'name'
           AND target_lang = ${lang}::lang_t AND source_lang <> ${lang}::lang_t
           AND review_status IN ('auto','approved','corrected')
         ORDER BY created_at DESC LIMIT 1) tn ON true
     WHERE t.slug = ${slug} AND t.verify_status IN ('verified','changed_needs_review')`;
  return rows[0] ?? null;
}

/** Tournaments that belong to a governing body: by level, or by who organises them (tournament alias t). */
export function orgClause(org: Org) {
  const o = ORGS[org];
  return db()`AND (t.level::text = ANY(${o.levels as string[]})
                   OR EXISTS (SELECT 1 FROM organisations og WHERE og.id = t.organiser_id AND (og.name ~* ${o.organisers} OR (${o.indianBodies} AND og.region = 'india'))))`;
}

export async function searchTournaments(q: string, limit = 30, org?: Org) {
  const raw = q.trim().slice(0, 80);
  if (raw.length < 2) return [];
  const term = raw.replace(/[%_\\]/g, (c) => '\\' + c); // escape LIKE wildcards
  return db()<{ slug: string; name_original: string; city: string | null; starts_on: Date | null; level: string; region: string }[]>`
    SELECT t.slug, t.name_original, t.city, t.starts_on, t.level, t.region
      FROM tournaments t LEFT JOIN organisations o ON o.id = t.organiser_id
     WHERE t.verify_status IN ('verified','changed_needs_review')
       ${org ? orgClause(org) : db()``}
       AND (t.name_original ILIKE ${'%' + term + '%'} OR t.city ILIKE ${'%' + term + '%'}
            OR t.venue ILIKE ${'%' + term + '%'} OR o.name ILIKE ${'%' + term + '%'})
     ORDER BY t.starts_on DESC NULLS LAST LIMIT ${limit}`;
}

export interface TournamentUpdate {
  id: string; field: string; old_value: string | null; new_value: string | null; evidence_url: string | null;
  quote_verified: boolean; created_at: Date;
}
/** Changes the tracker applied from official sources, newest first (public). */
export function tournamentUpdates(tournamentId: string, limit = 12) {
  return db()<TournamentUpdate[]>`
    SELECT id::text, field, old_value, new_value, evidence_url, quote_verified, created_at FROM tournament_updates
     WHERE tournament_id = ${tournamentId} AND status = 'applied' ORDER BY created_at DESC, id DESC LIMIT ${limit}`;
}
