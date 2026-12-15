import 'server-only';
import { db } from './db';
import type { Lang } from './i18n';
import { ORGS, type Org } from './news/orgs';
import { orgClause, TIERS, tierOf, type RegStatus, type Tier } from './registration';

/**
 * Data for the Calendar tab. Every date is a calendar day in India (IST), written YYYY-MM-DD,
 * so a deadline at 11:59 pm IST and a tournament day line up on the same square.
 */
export type Day = string;

const IST = 'Asia/Kolkata';
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit' });

/** The IST calendar day of an instant. */
export const istDay = (d: Date | string): Day => dayFmt.format(typeof d === 'string' ? new Date(d) : d);
export const today = (): Day => istDay(new Date());
const utc = (d: Day) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
export const addDays = (d: Day, n: number): Day => new Date(utc(d) + n * 86400_000).toISOString().slice(0, 10);
export const dayDiff = (a: Day, b: Day) => Math.round((utc(b) - utc(a)) / 86400_000);
/** Monday = 0 … Sunday = 6. Weeks start on Monday so a weekend event stays on one row. */
export const weekday = (d: Day) => (new Date(utc(d)).getUTCDay() + 6) % 7;
export const monthOf = (d: Day) => d.slice(0, 7);
export const addMonths = (m: string, n: number) => {
  const dt = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1));
  return dt.toISOString().slice(0, 7);
};
export const isMonth = (x: unknown): x is string => typeof x === 'string' && /^20\d{2}-(0[1-9]|1[0-2])$/.test(x);

/** Monday on or before the 1st, to Sunday on or after the last day: whole weeks. */
export function monthWeeks(m: string): Day[][] {
  const first = `${m}-01`;
  const last = addDays(`${addMonths(m, 1)}-01`, -1);
  let d = addDays(first, -weekday(first));
  const end = addDays(last, 6 - weekday(last));
  const weeks: Day[][] = [];
  while (d <= end) {
    const w: Day[] = [];
    for (let i = 0; i < 7; i++) { w.push(d); d = addDays(d, 1); }
    weeks.push(w);
  }
  return weeks;
}

export interface CalWindow {
  id: string;
  label: string | null;
  categories: string[];
  opensAt: string | null;
  closesAt: string | null;
  status: RegStatus;
  /** First highlighted day: the opening day, or (when the organiser gave none) the day we first listed it. */
  from: Day | null;
  /** Closing day. */
  to: Day | null;
  opensKnown: boolean;
  ageMin: number | null;
  ageMax: number | null;
  ageCutoff: Day | null;
  registerUrl: string | null;
  fee: string | null;
  feeCurrency: string | null;
  feeInr: string | null;
}

export interface PlayDay { day: Day; rounds: { name: string; n: number }[] }

export interface CalTournament {
  key: string;
  slug: string | null;
  name: string;
  level: string;
  tier: Tier;
  region: 'india' | 'global';
  categories: string[];
  city: string | null;
  stateCode: string | null;
  countryCode: string | null;
  startsOn: Day | null;
  endsOn: Day | null;
  eventStatus: 'scheduled' | 'postponed' | 'cancelled' | 'completed';
  windows: CalWindow[];
  /** Day the schedule / draw document appeared. */
  drawOn: Day | null;
  /** Live-scores page and day-by-day order of play, for events a scoring service covers. */
  liveSlug: string | null;
  play: PlayDay[];
}

export interface CalFilters { region?: 'india' | 'global'; tier?: Tier; category?: string; org?: Org }

interface Row {
  id: string; slug: string; name: string; level: string; categories: string[]; region: 'india' | 'global';
  city: string | null; state_code: string | null; country_code: string | null;
  starts_on: string | null; ends_on: string | null; event_status: CalTournament['eventStatus'];
  windows: {
    id: string; label: string | null; categories: string[]; opens_at: string | null; closes_at: string | null; status: RegStatus;
    listed_at: string | null; age_min: number | null; age_max: number | null; age_cutoff: string | null;
    register_url: string | null; fee: string | null; fee_cur: string | null; fee_inr: string | null;
  }[];
  draw_at: Date | null;
}

/**
 * Tournaments with anything to show between `from` and `to` (inclusive): play dates, an entry
 * window, or an order of play. Pro events that only the live-scores service knows are included too.
 */
export async function loadCalendar(lang: Lang, from: Day, to: Day, f: CalFilters = {}): Promise<CalTournament[]> {
  const sql = db();
  const tiers = f.tier ? (TIERS[f.tier] as unknown as string[]) : null;
  const rows = await sql<Row[]>`
    WITH w AS (
      SELECT r.tournament_id,
             json_agg(json_build_object(
               'id', r.id, 'label', rw.label, 'categories', r.categories, 'opens_at', r.opens_at, 'closes_at', r.closes_at,
               'status', r.status, 'listed_at', COALESCE(r.source_published_at, rw.detected_at),
               'age_min', r.age_min, 'age_max', r.age_max, 'age_cutoff', r.age_cutoff_date,
               'register_url', r.official_register_url, 'fee', r.entry_fee_amount, 'fee_cur', r.entry_fee_currency,
               'fee_inr', r.entry_fee_inr) ORDER BY r.closes_at NULLS LAST) AS windows,
             min(COALESCE(r.opens_at, r.source_published_at, rw.detected_at)) AS w_from,
             max(r.closes_at) AS w_to
        FROM public_registration r JOIN registration_windows rw ON rw.id = r.id
       GROUP BY r.tournament_id)
    SELECT t.id, t.slug, COALESCE(tn.text, t.name_original) AS name, t.level::text AS level, t.categories::text[] AS categories,
           t.region::text AS region, t.city, t.state_code, t.country_code,
           to_char(t.starts_on, 'YYYY-MM-DD') AS starts_on, to_char(t.ends_on, 'YYYY-MM-DD') AS ends_on, t.event_status,
           COALESCE(w.windows, '[]'::json) AS windows,
           (SELECT min(d.created_at) FROM tournament_documents d
             WHERE d.tournament_id = t.id AND d.kind = 'schedule' AND d.status = 'approved') AS draw_at
      FROM tournaments t
      LEFT JOIN w ON w.tournament_id = t.id
      LEFT JOIN LATERAL (
        SELECT text FROM translations
         WHERE entity_type = 'tournament' AND entity_id = t.id::text AND field_name = 'name'
           AND target_lang = ${lang}::lang_t AND source_lang <> ${lang}::lang_t
           AND review_status IN ('auto','approved','corrected')
         ORDER BY created_at DESC LIMIT 1) tn ON true
     WHERE t.verify_status IN ('verified','changed_needs_review')
       AND ((t.starts_on <= ${to}::date AND COALESCE(t.ends_on, t.starts_on) >= ${from}::date)
         OR (w.w_to IS NOT NULL AND (w.w_to AT TIME ZONE ${IST})::date >= ${from}::date
             AND (COALESCE(w.w_from, w.w_to) AT TIME ZONE ${IST})::date <= ${to}::date))
       ${f.region ? sql`AND t.region = ${f.region}::region_t` : sql``}
       ${tiers ? sql`AND t.level::text = ANY(${tiers})` : sql``}
       ${f.category ? sql`AND ${f.category}::category_t = ANY(t.categories)` : sql``}
       ${f.org ? orgClause(f.org) : sql``}`;

  // Pro events from the live-scores service: linked ones add an order of play; the rest stand alone.
  const orgLevels = f.org ? (ORGS[f.org].levels as string[]) : null;
  const live = await sql<{
    id: string; slug: string; tournament_id: string | null; name: string; level: string | null; region: 'india' | 'global';
    city: string | null; starts_on: string | null; ends_on: string | null; status: string;
  }[]>`
    SELECT id, slug, tournament_id, name, level, region, city,
           to_char(starts_on, 'YYYY-MM-DD') AS starts_on, to_char(ends_on, 'YYYY-MM-DD') AS ends_on, status
      FROM live_events
     WHERE starts_on <= ${to}::date AND COALESCE(ends_on, starts_on) >= ${from}::date
        OR tournament_id = ANY(${rows.map((r) => r.id)}::uuid[])`;
  const play = live.length ? await sql<{ event_id: string; d: string; round: string; rn: number | null; n: number }[]>`
    SELECT m.event_id, to_char(m.scheduled_at AT TIME ZONE COALESCE(e.timezone, ${IST}), 'YYYY-MM-DD') AS d,
           COALESCE(m.round_name, '') AS round, min(m.round_no) AS rn, count(*)::int AS n
      FROM live_matches m JOIN live_events e ON e.id = m.event_id
     WHERE m.event_id = ANY(${live.map((l) => l.id)}::uuid[]) AND m.scheduled_at IS NOT NULL AND m.status <> 'cancelled'
     GROUP BY 1, 2, 3 ORDER BY 2, 4 NULLS LAST` : [];
  const playBy = new Map<string, PlayDay[]>();
  for (const p of play) {
    const list = playBy.get(p.event_id) ?? [];
    let day = list.find((x) => x.day === p.d);
    if (!day) { day = { day: p.d, rounds: [] }; list.push(day); }
    day.rounds.push({ name: p.round, n: p.n });
    playBy.set(p.event_id, list);
  }

  const out: CalTournament[] = rows.map((r) => {
    const links = live.filter((l) => l.tournament_id === r.id);
    const days = links.flatMap((l) => playBy.get(l.id) ?? []);
    return {
      key: r.id, slug: r.slug, name: r.name, level: r.level, tier: tierOf(r.level), region: r.region, categories: r.categories,
      city: r.city, stateCode: r.state_code, countryCode: r.country_code, startsOn: r.starts_on, endsOn: r.ends_on,
      eventStatus: r.event_status,
      windows: r.windows.map((w) => {
        const to = w.closes_at ? istDay(w.closes_at) : null;
        const opensKnown = !!w.opens_at;
        // No published opening date: highlight from the day we first listed the entry, but only for
        // entries that were already taking entries then (never past the closing day).
        let start = w.opens_at ? istDay(w.opens_at) : w.listed_at && to ? istDay(w.listed_at) : null;
        if (start && to && start > to) start = to;
        return {
          id: w.id, label: w.label, categories: w.categories, opensAt: w.opens_at, closesAt: w.closes_at, status: w.status,
          from: start, to, opensKnown, ageMin: w.age_min, ageMax: w.age_max, ageCutoff: w.age_cutoff ? w.age_cutoff.slice(0, 10) : null,
          registerUrl: w.register_url, fee: w.fee, feeCurrency: w.fee_cur, feeInr: w.fee_inr,
        };
      }),
      drawOn: r.draw_at ? istDay(r.draw_at) : null,
      liveSlug: links.sort((a, b) => (b.starts_on ?? '').localeCompare(a.starts_on ?? ''))[0]?.slug ?? null,
      play: days.sort((a, b) => a.day.localeCompare(b.day)),
    };
  });

  // Live-only pro events (not on our tournament pages), kept to the filters they can match.
  const standalone = live.filter((l) => !l.tournament_id && l.starts_on
    && (!f.region || f.region === l.region)
    && (!f.tier || (TIERS[f.tier] as readonly string[]).includes(l.level ?? 'other'))
    && (!f.category || f.category === 'open')
    && (!orgLevels || orgLevels.includes(l.level ?? '')));
  for (const l of standalone) {
    const level = l.level ?? 'professional_tour';
    out.push({
      key: `live-${l.id}`, slug: null, name: l.name, level, tier: tierOf(level), region: l.region, categories: ['open'],
      city: l.city, stateCode: null, countryCode: null, startsOn: l.starts_on, endsOn: l.ends_on,
      eventStatus: l.status === 'finished' ? 'completed' : 'scheduled', windows: [], drawOn: null,
      liveSlug: l.slug, play: playBy.get(l.id) ?? [],
    });
  }
  return out;
}
