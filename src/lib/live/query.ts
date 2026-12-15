import 'server-only';
import { db } from '../db';
import { ORGS, type Org } from '../news/orgs';
import { orgClause } from '../registration';
import type { Frame, Prize, RoundInfo } from './types';

export interface LiveMatch {
  id: string; event_id: string; event_slug: string; event_name: string;
  round_no: number | null; round_name: string | null; match_no: number | null; best_of: number | null;
  p1_name: string | null; p2_name: string | null; p1_country: string | null; p2_country: string | null;
  score1: number | null; score2: number | null; winner: 1 | 2 | null; frames: Frame[] | null;
  status: 'scheduled' | 'live' | 'on_break' | 'finished' | 'walkover' | 'cancelled';
  scheduled_at: Date | null; estimated: boolean; started_at: Date | null; ended_at: Date | null;
  table_no: string | null; session: string | null; note: string | null;
  live_url: string | null; details_url: string | null; video_url: string | null; updated_at: Date;
}

export interface LiveEvent {
  id: string; slug: string; provider: 'snookerorg' | 'cuescore' | 'wst'; name: string; level: string | null; tour: string | null;
  region: 'india' | 'global'; country: string | null; city: string | null; venue: string | null;
  starts_on: string | null; ends_on: string | null; status: 'upcoming' | 'running' | 'finished';
  sponsor: string | null; prizes: Prize[] | null; prize_currency: string | null; rounds: RoundInfo[] | null;
  winner: string | null; official_url: string | null; source_url: string; error: string | null;
  matches_checked_at: Date | null; tournament_slug: string | null; image_url: string | null; media_terms: string[];
  live: number; played: number; total: number; current_round: string | null; next_at: Date | null;
}

/** A tournament from our Registration pages that is being played now but has no live-score feed. */
export interface RunningTournament {
  id: string; slug: string; name: string; level: string; region: 'india' | 'global'; city: string | null; state_code: string | null;
  venue: string | null; starts_on: string; ends_on: string | null; official_url: string | null; image_url: string | null;
  organiser: string | null; documents: number;
  prize_fund: string | null; prize_currency: string | null; live_scores_url: string | null; source_official: boolean | null;
  media_terms: string[];
}

/** Live events belonging to a governing body (alias e = live_events, t = linked tournament). */
function eventOrg(org?: Org) {
  const sql = db();
  if (!org) return sql``;
  const o = ORGS[org];
  return org === 'wpbsa'
    ? sql`AND (e.tour IN ('main','q','seniors','women') OR e.name ~* ${o.pattern} OR e.name ~* 'Q Tour|WSF|World Snooker')`
    : sql`AND (e.region = 'india' OR e.name ~* ${o.pattern} OR e.name ~* 'IBSF|ACBS|EBSA|Asian|National')`;
}

const EVENT_COLS = (sql: ReturnType<typeof db>) => sql`
  e.id, e.slug, e.provider, e.name, e.level, e.tour, e.region, e.country, e.city, e.venue,
  e.starts_on::text, e.ends_on::text, e.status, e.sponsor, e.prizes, e.prize_currency, e.rounds, e.winner,
  e.official_url, e.source_url, e.error, e.matches_checked_at, t.slug AS tournament_slug, t.image_url, COALESCE(t.media_terms, '{}') AS media_terms,
  COALESCE(s.live, 0) AS live, COALESCE(s.played, 0) AS played, COALESCE(s.total, 0) AS total, s.current_round, s.next_at`;

const STATS = (sql: ReturnType<typeof db>) => sql`
  LEFT JOIN LATERAL (
    SELECT count(*) FILTER (WHERE m.status IN ('live','on_break'))::int AS live,
           count(*) FILTER (WHERE m.status IN ('finished','walkover'))::int AS played,
           count(*)::int AS total,
           (SELECT round_name FROM live_matches x WHERE x.event_id = e.id AND x.status <> 'cancelled'
              AND (x.status IN ('live','on_break','scheduled')) ORDER BY x.round_no NULLS LAST, x.scheduled_at NULLS LAST LIMIT 1) AS current_round,
           min(m.scheduled_at) FILTER (WHERE m.status = 'scheduled' AND m.scheduled_at > now() - interval '30 minutes') AS next_at
      FROM live_matches m WHERE m.event_id = e.id) s ON true`;

/** Events being played, starting within two weeks, or finished in the last three days. */
export async function listLiveEvents(org?: Org): Promise<LiveEvent[]> {
  const sql = db();
  return sql<LiveEvent[]>`
    SELECT ${EVENT_COLS(sql)}
      FROM live_events e LEFT JOIN tournaments t ON t.id = e.tournament_id
      ${STATS(sql)}
     WHERE e.starts_on IS NOT NULL
       AND e.starts_on <= current_date + 14 AND COALESCE(e.ends_on, e.starts_on) >= current_date - 3
       ${eventOrg(org)}
     ORDER BY (COALESCE(s.live, 0) > 0) DESC, (e.region = 'india') DESC,
              CASE e.status WHEN 'running' THEN 0 WHEN 'upcoming' THEN 1 ELSE 2 END,
              level_rank(COALESCE(e.level, 'amateur_open')::event_level_t), e.starts_on`;
}

export async function getLiveEvent(slug: string): Promise<LiveEvent | null> {
  const sql = db();
  const [e] = await sql<LiveEvent[]>`
    SELECT ${EVENT_COLS(sql)} FROM live_events e LEFT JOIN tournaments t ON t.id = e.tournament_id ${STATS(sql)}
     WHERE e.slug = ${slug}`;
  return e ?? null;
}

const MATCH_COLS = (sql: ReturnType<typeof db>) => sql`
  m.id, m.event_id, e.slug AS event_slug, e.name AS event_name, m.round_no, m.round_name, m.match_no, m.best_of,
  m.p1_name, m.p2_name, m.p1_country, m.p2_country, m.score1, m.score2, m.winner, m.frames, m.status,
  m.scheduled_at, m.estimated, m.started_at, m.ended_at, m.table_no, m.session, m.note,
  m.live_url, m.details_url, m.video_url, m.updated_at`;

/** Matches being played now, across every event. */
export async function liveMatches(org?: Org): Promise<LiveMatch[]> {
  const sql = db();
  return sql<LiveMatch[]>`
    SELECT ${MATCH_COLS(sql)} FROM live_matches m JOIN live_events e ON e.id = m.event_id
     WHERE m.status IN ('live','on_break') ${eventOrg(org)}
     ORDER BY (e.region = 'india') DESC, level_rank(COALESCE(e.level, 'amateur_open')::event_level_t), m.round_no DESC NULLS LAST, m.match_no`;
}

export async function eventMatches(eventId: string): Promise<LiveMatch[]> {
  const sql = db();
  return sql<LiveMatch[]>`
    SELECT ${MATCH_COLS(sql)} FROM live_matches m JOIN live_events e ON e.id = m.event_id
     WHERE m.event_id = ${eventId} AND m.status <> 'cancelled'
     ORDER BY m.round_no NULLS LAST, m.scheduled_at NULLS LAST, m.match_no`;
}

/**
 * Tournaments on our Registration pages that no live-score service covers: being played today
 * (soon = false), or starting within the next 14 days (soon = true).
 */
export async function runningTournaments(org?: Org, soon = false): Promise<RunningTournament[]> {
  const sql = db();
  return sql<RunningTournament[]>`
    SELECT t.id, t.slug, t.name_original AS name, t.level::text AS level, t.region::text AS region, t.city, t.state_code, t.venue,
           t.starts_on::text, t.ends_on::text, t.official_url, t.image_url, o.name AS organiser,
           t.prize_fund, t.prize_currency, t.live_scores_url, t.media_terms,
           (SELECT is_official FROM sources s WHERE s.id = t.source_id) AS source_official,
           (SELECT count(*)::int FROM tournament_documents d WHERE d.tournament_id = t.id AND d.status = 'approved') AS documents
      FROM tournaments t LEFT JOIN organisations o ON o.id = t.organiser_id
     WHERE t.verify_status = 'verified'
       ${soon ? sql`AND t.starts_on > current_date AND t.starts_on <= current_date + 14`
              // No end date published: treat it as running for a week from its start.
              : sql`AND t.starts_on <= current_date AND COALESCE(t.ends_on, t.starts_on + 6) >= current_date`}
       AND COALESCE(t.event_status, '') <> 'cancelled'
       AND NOT EXISTS (SELECT 1 FROM live_events e WHERE e.tournament_id = t.id)
       ${org ? orgClause(org) : sql``}
     ORDER BY ${soon ? sql`t.starts_on, (t.region = 'india') DESC, level_rank(t.level)` : sql`(t.region = 'india') DESC, level_rank(t.level), t.starts_on`}`;
}

/** A short fingerprint of everything on the page, so open pages redraw only when something changed. */
export async function liveVersion(): Promise<string> {
  const [r] = await db()<{ v: string }[]>`
    SELECT concat_ws(':', (SELECT max(updated_at) FROM live_matches), (SELECT max(updated_at) FROM live_events),
                     (SELECT count(*) FROM live_matches WHERE status IN ('live','on_break')),
                     -- streams going on air and new stories redraw the cards too
                     (SELECT max(fetched_at) FROM items), (SELECT count(*) FROM items WHERE embed->>'live' = 'live')) AS v`;
  return r.v;
}

export async function lastCycle(): Promise<Date | null> {
  const [r] = await db()<{ at: Date }[]>`SELECT polled_at AS at FROM live_polls WHERE key = 'cycle'`;
  return r?.at ?? null;
}

/** The live-scores page for a tournament on our Registration pages, if a scoring service covers it. */
export async function liveEventFor(tournamentId: string): Promise<string | null> {
  const [r] = await db()<{ slug: string }[]>`SELECT slug FROM live_events WHERE tournament_id = ${tournamentId} ORDER BY starts_on DESC NULLS LAST LIMIT 1`;
  return r?.slug ?? null;
}
