/**
 * Live scores import. Runs from the `live` worker job (cron, every minute) and when
 * someone has the Live scores page open, sharing one pace through live_polls:
 *
 *   snooker.org  season's events every 6 h; rounds, prize money and players every 12 h;
 *                matches being played every minute; each running event's full list
 *                every 3 min while it has a live match, else every 10 min.
 *   CueScore     new tournament links every hour; each running tournament every 2 min.
 *   WST          the season's professional events every 6 h; each running event's matches
 *                every minute while one is being played (or about to start), else every 5 min;
 *                frame scores for matches being played, and once for each finished match.
 *
 * WST (wst.tv) is the official source for the professional tour, so snooker.org's main-tour
 * events are left out to avoid showing each tournament twice.
 */
import { createHash } from 'node:crypto';
import { db } from '../db';
import { csEvent, csMatches, csTournament, cueScoreIds, isCueSnooker } from './cuescore';
import { playerName, seasonOf, snookerOrgConfigured, soGet, toEvent, toMatch, toRounds } from './snookerorg';
import type { LiveEventIn, LiveMatchIn, RoundInfo } from './types';
import { toEvent as wstEvent, toMatch as wstMatch, toRounds as wstRounds, wstEventMatches, wstFrames, wstSeason } from './wst';

const MIN = 60_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 86_400_000).toISOString().slice(0, 10);

async function due(key: string, everyMs: number): Promise<boolean> {
  const [r] = await db()<{ at: Date }[]>`SELECT polled_at AS at FROM live_polls WHERE key = ${key}`;
  return !r || Date.now() - r.at.getTime() >= everyMs;
}
async function mark(key: string, result: string) {
  await db()`INSERT INTO live_polls (key, polled_at, result) VALUES (${key}, now(), ${result.slice(0, 300)})
             ON CONFLICT (key) DO UPDATE SET polled_at = now(), result = EXCLUDED.result`;
}

function slugFor(e: LiveEventIn): string {
  const base = e.name.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 70);
  return `${base}-${createHash('sha1').update(`${e.provider}:${e.externalId}`).digest('hex').slice(0, 6)}`;
}

function statusOf(start: string | null, end: string | null): 'upcoming' | 'running' | 'finished' {
  const t = today();
  if (start && start > t) return 'upcoming';
  if (end && end < t) return 'finished';
  return start ? 'running' : 'upcoming';
}

export async function upsertEvent(e: LiveEventIn): Promise<string> {
  const [r] = await db()<{ id: string }[]>`
    INSERT INTO live_events (provider, external_id, slug, name, level, tour, region, country, city, venue,
      starts_on, ends_on, timezone, sponsor, discipline, official_url, source_url, status)
    VALUES (${e.provider}, ${e.externalId}, ${slugFor(e)}, ${e.name}, ${e.level}, ${e.tour}, ${e.region}, ${e.country},
      ${e.city}, ${e.venue}, ${e.startsOn}, ${e.endsOn}, ${e.timezone}, ${e.sponsor}, ${e.discipline},
      ${e.officialUrl}, ${e.sourceUrl}, ${statusOf(e.startsOn, e.endsOn)})
    ON CONFLICT (provider, external_id) DO UPDATE SET
      name = EXCLUDED.name, level = COALESCE(EXCLUDED.level, live_events.level), tour = COALESCE(EXCLUDED.tour, live_events.tour),
      region = EXCLUDED.region, country = COALESCE(EXCLUDED.country, live_events.country),
      city = COALESCE(EXCLUDED.city, live_events.city), venue = COALESCE(EXCLUDED.venue, live_events.venue),
      starts_on = COALESCE(EXCLUDED.starts_on, live_events.starts_on), ends_on = COALESCE(EXCLUDED.ends_on, live_events.ends_on),
      timezone = COALESCE(EXCLUDED.timezone, live_events.timezone), sponsor = COALESCE(EXCLUDED.sponsor, live_events.sponsor),
      official_url = COALESCE(EXCLUDED.official_url, live_events.official_url), source_url = EXCLUDED.source_url,
      status = EXCLUDED.status, updated_at = now()
    RETURNING id`;
  return r.id;
}

export async function upsertMatches(eventId: string, ms: LiveMatchIn[]) {
  const sql = db();
  for (const m of ms) {
    await sql`
      INSERT INTO live_matches (event_id, external_id, round_no, round_name, match_no, best_of, p1_id, p2_id, p1_name, p2_name,
        p1_country, p2_country, score1, score2, winner, frames, status, scheduled_at, estimated, started_at, ended_at,
        table_no, session, note, live_url, details_url, video_url, source_mod_at)
      VALUES (${eventId}, ${m.externalId}, ${m.roundNo}, ${m.roundName}, ${m.matchNo}, ${m.bestOf}, ${m.p1Id}, ${m.p2Id},
        ${m.p1Name}, ${m.p2Name}, ${m.p1Country}, ${m.p2Country}, ${m.score1}, ${m.score2}, ${m.winner},
        ${m.frames ? sql.json(m.frames as never) : null}, ${m.status}, ${m.scheduledAt}, ${m.estimated}, ${m.startedAt},
        ${m.endedAt}, ${m.tableNo}, ${m.session}, ${m.note}, ${m.liveUrl}, ${m.detailsUrl}, ${m.videoUrl}, ${m.sourceModAt})
      ON CONFLICT (event_id, external_id) DO UPDATE SET
        round_no = EXCLUDED.round_no, round_name = COALESCE(EXCLUDED.round_name, live_matches.round_name),
        match_no = EXCLUDED.match_no, best_of = COALESCE(EXCLUDED.best_of, live_matches.best_of),
        p1_id = EXCLUDED.p1_id, p2_id = EXCLUDED.p2_id,
        p1_name = COALESCE(EXCLUDED.p1_name, live_matches.p1_name), p2_name = COALESCE(EXCLUDED.p2_name, live_matches.p2_name),
        p1_country = COALESCE(EXCLUDED.p1_country, live_matches.p1_country), p2_country = COALESCE(EXCLUDED.p2_country, live_matches.p2_country),
        score1 = EXCLUDED.score1, score2 = EXCLUDED.score2, winner = EXCLUDED.winner,
        frames = COALESCE(EXCLUDED.frames, live_matches.frames), status = EXCLUDED.status,
        scheduled_at = EXCLUDED.scheduled_at, estimated = EXCLUDED.estimated, started_at = EXCLUDED.started_at,
        ended_at = EXCLUDED.ended_at, table_no = EXCLUDED.table_no, session = EXCLUDED.session, note = EXCLUDED.note,
        live_url = EXCLUDED.live_url, details_url = EXCLUDED.details_url, video_url = EXCLUDED.video_url,
        source_mod_at = EXCLUDED.source_mod_at, updated_at = now()`;
  }
  await sql`UPDATE live_events SET matches_checked_at = now(), error = NULL WHERE id = ${eventId}`;
}

/** The winner of the last round, once an event's final has finished. */
async function settleWinners() {
  await db()`
    UPDATE live_events e SET winner = f.name
    FROM (SELECT DISTINCT ON (event_id) event_id,
            CASE winner WHEN 1 THEN p1_name WHEN 2 THEN p2_name END AS name, status, round_no
          FROM live_matches ORDER BY event_id, round_no DESC NULLS LAST, match_no) f
    WHERE f.event_id = e.id AND f.status IN ('finished','walkover') AND f.name IS NOT NULL
      AND (e.ends_on IS NULL OR e.ends_on <= current_date) AND e.winner IS DISTINCT FROM f.name`;
  await db()`
    UPDATE live_events SET status = CASE WHEN starts_on > current_date THEN 'upcoming'
                                         WHEN ends_on < current_date THEN 'finished' ELSE 'running' END
    WHERE starts_on IS NOT NULL`;
}

/** Ties a live event to the tournament on our Registration pages with the same dates and name. */
async function linkTournaments() {
  const sql = db();
  const open = await sql<{ id: string; name: string; starts_on: string; ends_on: string | null }[]>`
    SELECT id, name, starts_on::text, ends_on::text FROM live_events WHERE tournament_id IS NULL AND starts_on IS NOT NULL`;
  const words = (s: string) => new Set(s.toLowerCase().replace(/\b(the|of|and|snooker|championships?|open|tour|20\d\d(\/\d\d)?)\b/g, ' ').split(/[^a-z0-9]+/).filter((w) => w.length > 1));
  for (const e of open) {
    const cands = await sql<{ id: string; name: string }[]>`
      SELECT id, name_original AS name FROM tournaments
      WHERE verify_status = 'verified' AND starts_on IS NOT NULL
        AND starts_on <= COALESCE(${e.ends_on}::date, ${e.starts_on}::date) + 2
        AND COALESCE(ends_on, starts_on) >= ${e.starts_on}::date - 2`;
    const a = words(e.name);
    let best: { id: string; score: number } | null = null;
    for (const c of cands) {
      const b = words(c.name);
      const common = [...a].filter((w) => b.has(w)).length;
      const score = common / Math.max(1, Math.min(a.size, b.size));
      if (common >= 1 && score >= 0.6 && (!best || score > best.score)) best = { id: c.id, score };
    }
    if (best) await sql`UPDATE live_events SET tournament_id = ${best.id} WHERE id = ${e.id}`;
  }
}

async function snookerOrg(log: string[]) {
  const sql = db();
  const t = today();
  if (await due('so:events', 6 * 60 * MIN)) {
    const seasons = [seasonOf(), seasonOf(new Date(Date.now() + 30 * 86_400_000))];
    let n = 0;
    for (const s of [...new Set(seasons)]) {
      for (const row of await soGet({ t: 5, s })) {
        const e = toEvent(row);
        if (!e || !e.startsOn || e.tour === 'main') continue; // the professional tour comes from WST
        if (e.startsOn > addDays(t, 30) || (e.endsOn ?? e.startsOn) < addDays(t, -7)) continue;
        await upsertEvent(e); n++;
      }
      await sleep(1500);
    }
    await mark('so:events', `${n} events`); log.push(`snooker.org events ${n}`);
  }

  const running = await sql<{ id: string; external_id: string; rounds: RoundInfo[] | null }[]>`
    SELECT id, external_id, rounds FROM live_events
    WHERE provider = 'snookerorg' AND starts_on <= current_date + 1 AND COALESCE(ends_on, starts_on) >= current_date - 1`;

  for (const e of running) {
    if (!(await due(`so:details:${e.external_id}`, 12 * 60 * MIN))) continue;
    const r = toRounds(await soGet({ t: 12, e: e.external_id }));
    await sleep(1500);
    const players = await soGet({ t: 9, e: e.external_id });
    for (const p of players) {
      const name = playerName(p); if (!name || !p.ID) continue;
      await sql`INSERT INTO live_players (provider, external_id, name, country) VALUES ('snookerorg', ${String(p.ID)}, ${name}, ${(p.Nationality as string) || null})
                ON CONFLICT (provider, external_id) DO UPDATE SET name = EXCLUDED.name, country = EXCLUDED.country, updated_at = now()`;
    }
    await sql`UPDATE live_events SET rounds = ${sql.json(r.rounds as never)}, prizes = ${r.prizes.length ? sql.json(r.prizes as never) : null},
              prize_currency = ${r.currency}, details_checked_at = now() WHERE id = ${e.id}`;
    e.rounds = r.rounds;
    await mark(`so:details:${e.external_id}`, `${r.rounds.length} rounds, ${players.length} players`);
    await sleep(1500);
  }

  const playerMap = async () => new Map((await sql<{ external_id: string; name: string; country: string | null }[]>`
    SELECT external_id, name, country FROM live_players WHERE provider = 'snookerorg'`).map((p) => [p.external_id, p]));
  const roundMap = (rounds: RoundInfo[] | null) => new Map((rounds ?? []).map((r) => [r.no, r]));
  let players = await playerMap();

  if (await due('so:ongoing', 55_000)) {
    const rows = await soGet({ t: 7 });
    const byEvent = new Map<string, typeof rows>();
    for (const m of rows) { const k = String(m.EventID ?? ''); byEvent.set(k, [...(byEvent.get(k) ?? []), m]); }
    for (const [ext, ms] of byEvent) {
      const [ev] = await sql<{ id: string; rounds: RoundInfo[] | null }[]>`SELECT id, rounds FROM live_events WHERE provider = 'snookerorg' AND external_id = ${ext}`;
      if (!ev) continue;
      // Players not seen yet (a late replacement): fetch the event's players again.
      if (ms.some((m) => (m.Player1ID && !players.has(String(m.Player1ID))) || (m.Player2ID && !players.has(String(m.Player2ID))))) {
        await sql`DELETE FROM live_polls WHERE key = ${`so:details:${ext}`}`;
      }
      await upsertMatches(ev.id, ms.map((m) => toMatch(m, roundMap(ev.rounds), players)).filter((m): m is LiveMatchIn => !!m));
    }
    await mark('so:ongoing', `${rows.length} matches`); log.push(`snooker.org live ${rows.length}`);
  }

  for (const e of running) {
    const [{ live }] = await sql<{ live: number }[]>`SELECT count(*)::int AS live FROM live_matches WHERE event_id = ${e.id} AND status IN ('live','on_break')`;
    if (!(await due(`so:matches:${e.external_id}`, (live ? 3 : 10) * MIN))) continue;
    await sleep(1500);
    players = await playerMap();
    const ms = (await soGet({ t: 6, e: e.external_id })).map((m) => toMatch(m, roundMap(e.rounds), players)).filter((m): m is LiveMatchIn => !!m);
    await upsertMatches(e.id, ms);
    await mark(`so:matches:${e.external_id}`, `${ms.length} matches`); log.push(`snooker.org event ${e.external_id}: ${ms.length}`);
  }
}

async function saveCueScore(id: string): Promise<string> {
  const d = await csTournament(id);
  if (!d) return 'not found';
  if (!isCueSnooker(d)) return `skipped (${String(d.discipline)})`;
  const ev = csEvent(d);
  if (ev.endsOn && ev.endsOn < addDays(today(), -3)) return 'finished earlier';
  const eventId = await upsertEvent(ev);
  const { matches, rounds, owner } = csMatches(d);
  await db()`UPDATE live_events SET rounds = ${db().json(rounds as never)}, sponsor = COALESCE(sponsor, ${owner}), details_checked_at = now() WHERE id = ${eventId}`;
  await upsertMatches(eventId, matches);
  return `${matches.length} matches`;
}

async function cueScore(log: string[]) {
  const sql = db();
  if (await due('cs:discover', 60 * MIN)) {
    const texts = await sql<{ t: string }[]>`
      SELECT concat_ws(' ', url, summary_original, embed::text) AS t FROM items
        WHERE (url ILIKE '%cuescore.com/tournament/%' OR summary_original ILIKE '%cuescore.com/tournament/%' OR embed::text ILIKE '%cuescore.com/tournament/%')
          AND published_at > now() - interval '60 days'
      UNION ALL SELECT url FROM tournament_documents WHERE url ILIKE '%cuescore.com/tournament/%'
      UNION ALL SELECT official_url FROM tournaments WHERE official_url ILIKE '%cuescore.com/tournament/%'
      UNION ALL SELECT registration_url FROM registration_windows WHERE registration_url ILIKE '%cuescore.com/tournament/%'`;
    const ids = new Set([...texts.flatMap((r) => cueScoreIds(r.t ?? '')), ...(process.env.CUESCORE_TOURNAMENTS ?? '').split(/[\s,]+/).filter((x) => /^\d{5,12}$/.test(x))]);
    const known = new Set((await sql<{ external_id: string }[]>`SELECT external_id FROM live_events WHERE provider = 'cuescore'`).map((r) => r.external_id));
    let n = 0;
    for (const id of ids) {
      if (known.has(id)) continue;
      try { log.push(`cuescore ${id}: ${await saveCueScore(id)}`); n++; } catch (e) { log.push(`cuescore ${id}: ${(e as Error).message}`); }
      await sleep(8000); // CueScore asks for 8 s between requests
    }
    await mark('cs:discover', `${ids.size} links, ${n} new`);
  }
  const running = await sql<{ external_id: string }[]>`
    SELECT external_id FROM live_events WHERE provider = 'cuescore'
      AND COALESCE(starts_on, current_date) <= current_date + 1 AND COALESCE(ends_on, starts_on, current_date) >= current_date - 1`;
  for (const e of running) {
    if (!(await due(`cs:${e.external_id}`, 2 * MIN))) continue;
    try { const r = await saveCueScore(e.external_id); await mark(`cs:${e.external_id}`, r); log.push(`cuescore ${e.external_id}: ${r}`); }
    catch (err) {
      await mark(`cs:${e.external_id}`, (err as Error).message);
      await sql`UPDATE live_events SET error = ${(err as Error).message} WHERE provider = 'cuescore' AND external_id = ${e.external_id}`;
    }
    await sleep(8000);
  }
}

async function wst(log: string[]) {
  const sql = db();
  const t = today();
  if (await due('wst:events', 6 * 60 * MIN)) {
    const seasons = [seasonOf(new Date(Date.now() - 7 * 86_400_000)), seasonOf(new Date(Date.now() + 30 * 86_400_000))];
    let n = 0;
    for (const s of [...new Set(seasons)]) {
      for (const row of await wstSeason(s)) {
        const e = wstEvent(row);
        if (!e || !e.startsOn) continue;
        if (e.startsOn > addDays(t, 30) || (e.endsOn ?? e.startsOn) < addDays(t, -7)) continue;
        await upsertEvent(e); n++;
      }
      await sleep(1000);
    }
    await mark('wst:events', `${n} events`); log.push(`wst events ${n}`);
  }

  const running = await sql<{ id: string; external_id: string; timezone: string | null; hot: boolean }[]>`
    SELECT e.id, e.external_id, e.timezone,
           EXISTS (SELECT 1 FROM live_matches m WHERE m.event_id = e.id
                     AND (m.status IN ('live','on_break')
                          OR (m.status = 'scheduled' AND m.scheduled_at BETWEEN now() - interval '3 hours' AND now() + interval '15 minutes'))) AS hot
      FROM live_events e
     WHERE e.provider = 'wst' AND e.starts_on <= current_date + 1 AND COALESCE(e.ends_on, e.starts_on) >= current_date - 1`;

  for (const e of running) {
    if (!(await due(`wst:matches:${e.external_id}`, e.hot ? 55_000 : 5 * MIN))) continue;
    try {
      const rows = await wstEventMatches(e.external_id);
      const matchIdOf = new Map(rows.map((r) => [String(r.key), r.id ? String(r.id) : null]));
      const rounds = wstRounds(rows);
      const byName = new Map(rounds.map((r) => [r.name, r]));
      const before = new Map((await sql<{ external_id: string; status: string; ended_at: Date | null; has_frames: boolean }[]>`
        SELECT external_id, status, ended_at, frames IS NOT NULL AS has_frames FROM live_matches WHERE event_id = ${e.id}`).map((r) => [r.external_id, r]));
      const ms = rows.map((r) => wstMatch(r, byName, e.timezone ?? 'Europe/London')).filter((m): m is LiveMatchIn => !!m);
      // WST gives no finishing time: keep the one we saw, else now if we watched it end, else its start.
      for (const m of ms) {
        if (m.status !== 'finished' && m.status !== 'walkover') continue;
        const was = before.get(m.externalId);
        m.endedAt = was?.ended_at?.toISOString()
          ?? (was && (was.status === 'live' || was.status === 'on_break') ? new Date().toISOString() : m.scheduledAt);
      }
      await sql`UPDATE live_events SET rounds = ${sql.json(rounds as never)}, details_checked_at = now() WHERE id = ${e.id}`;
      await upsertMatches(e.id, ms);

      // Frame scores: every pass for matches on the table, once for finished ones.
      const want = [
        ...ms.filter((m) => m.status === 'live' || m.status === 'on_break'),
        ...ms.filter((m) => (m.status === 'finished') && !before.get(m.externalId)?.has_frames).slice(0, 20),
      ];
      let framed = 0;
      for (const m of want) {
        const matchId = matchIdOf.get(m.externalId);
        if (!matchId) continue;
        try {
          const f = await wstFrames(matchId);
          if (!f) continue;
          const live = m.status === 'live' || m.status === 'on_break';
          await sql`UPDATE live_matches SET frames = ${sql.json(f.frames as never)},
                      score1 = CASE WHEN ${live} THEN COALESCE(${f.score1}, score1) ELSE score1 END,
                      score2 = CASE WHEN ${live} THEN COALESCE(${f.score2}, score2) ELSE score2 END,
                      updated_at = now()
                    WHERE event_id = ${e.id} AND external_id = ${m.externalId}
                      AND (frames IS DISTINCT FROM ${sql.json(f.frames as never)} OR score1 IS DISTINCT FROM ${f.score1} OR score2 IS DISTINCT FROM ${f.score2})`;
          framed++;
        } catch (err) { log.push(`wst frames ${m.externalId}: ${(err as Error).message}`); }
        await sleep(300);
      }
      await mark(`wst:matches:${e.external_id}`, `${ms.length} matches, ${framed} framed`);
      log.push(`wst event ${e.external_id}: ${ms.length} matches, ${framed} framed`);
    } catch (err) {
      await mark(`wst:matches:${e.external_id}`, (err as Error).message);
      await sql`UPDATE live_events SET error = ${(err as Error).message} WHERE id = ${e.id}`;
      log.push(`wst event ${e.external_id}: ${(err as Error).message}`);
    }
    await sleep(1000);
  }
}

/** One pass over every live-score source that is due. Only one pass runs at a time, across processes. */
export async function ingestLive(): Promise<{ ran: boolean; log: string[] }> {
  const sql = db();
  const log: string[] = [];
  // A lease row instead of an advisory lock: session locks don't survive a transaction-mode
  // connection pooler (Neon on Vercel). A pass that dies leaves the lease to expire after 5 minutes.
  const lease = await sql`
    INSERT INTO live_polls (key, polled_at, result) VALUES ('lock', now(), 'running')
    ON CONFLICT (key) DO UPDATE SET polled_at = now(), result = 'running'
      WHERE live_polls.result <> 'running' OR live_polls.polled_at < now() - interval '5 minutes'
    RETURNING key`;
  if (lease.length === 0) return { ran: false, log: ['another pass is running'] };
  {
    try {
      if (snookerOrgConfigured()) {
        try { await snookerOrg(log); } catch (e) { log.push(`snooker.org: ${(e as Error).message}`); await mark('so:error', (e as Error).message); }
      } else log.push('snooker.org: not connected (SNOOKER_ORG_REQUESTED_BY not set)');
      try { await wst(log); } catch (e) { log.push(`wst: ${(e as Error).message}`); await mark('wst:error', (e as Error).message); }
      try { await cueScore(log); } catch (e) { log.push(`cuescore: ${(e as Error).message}`); }
      await settleWinners();
      await linkTournaments();
      await mark('cycle', log.join('; ') || 'nothing due');
    } finally {
      await sql`UPDATE live_polls SET result = 'free' WHERE key = 'lock'`;
    }
  }
  return { ran: true, log };
}

const g = globalThis as unknown as { __liveRun?: Promise<unknown> | null; __liveAt?: number };

export function refreshLive(): Promise<unknown> {
  g.__liveAt = Date.now();
  g.__liveRun ??= ingestLive().catch((e) => console.error('live refresh failed:', e)).finally(() => { g.__liveRun = null; });
  return g.__liveRun;
}

export async function liveIsStale(): Promise<boolean> {
  if (g.__liveAt && Date.now() - g.__liveAt < 50_000) return false;
  return due('cycle', 50_000);
}
