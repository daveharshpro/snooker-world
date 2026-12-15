/**
 * World Snooker Tour (wst.tv): the data behind www.wst.tv/matches, for every professional
 * event (BetVictor series, UK Championship, Masters, qualifiers, Championship League, ...).
 * Public JSON, no key needed.
 *
 *   tournaments.../v2/?season=<year>                    the season's events
 *   tournaments.../v2/<id>/draws?format=json            the whole draw, later rounds included
 *   matches.../v2/?filter=tournamentID:eq:<id>          an event's matches, 100 a page (links.next);
 *                                                       for events without a draw (Shoot Out, leagues)
 *   snooker.graph.../graphql  matchStatus(matchId)      frame-by-frame points and 50+ breaks
 *
 * Match times are the venue's local time, without a zone.
 */
import { day, num, str, type Frame, type LiveEventIn, type LiveMatchIn, type MatchStatus, type RoundInfo } from './types';

const TOURNAMENTS = 'https://tournaments.snooker.web.gc.wstservices.co.uk/v2';
const MATCHES = 'https://matches.snooker.web.gc.wstservices.co.uk/v2';
const GRAPH = 'https://snooker.graph.gc.wstservices.co.uk/graphql';
const SITE = 'https://www.wst.tv';

type Row = Record<string, unknown>;
const obj = (v: unknown): Row => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Row) : {});
const arr = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((x): x is Row => !!x && typeof x === 'object') : []);
const HEADERS = { Accept: 'application/json', Origin: SITE, Referer: `${SITE}/`, 'User-Agent': 'SnookerWorldBot/0.1' };

async function getJson(url: string): Promise<Row> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20_000), cache: 'no-store' });
  if (!res.ok) throw new Error(`WST ${res.status} for ${url.replace(/^https:\/\/([a-z]+)\..*?\/v2/, '$1')}`);
  return obj(await res.json());
}

/** Venue country → time zone, for turning WST's local match times into instants. */
const TZ: Record<string, string> = {
  england: 'Europe/London', scotland: 'Europe/London', wales: 'Europe/London', 'northern ireland': 'Europe/London',
  'united kingdom': 'Europe/London', ireland: 'Europe/Dublin', china: 'Asia/Shanghai', 'hong kong': 'Asia/Hong_Kong',
  macau: 'Asia/Macau', germany: 'Europe/Berlin', belgium: 'Europe/Brussels', austria: 'Europe/Vienna', poland: 'Europe/Warsaw',
  latvia: 'Europe/Riga', malta: 'Europe/Malta', turkey: 'Europe/Istanbul', 'saudi arabia': 'Asia/Riyadh', bahrain: 'Asia/Bahrain',
  qatar: 'Asia/Qatar', india: 'Asia/Kolkata', thailand: 'Asia/Bangkok', australia: 'Australia/Melbourne', morocco: 'Africa/Casablanca',
};
export const tzFor = (country: string | null) => TZ[(country ?? '').trim().toLowerCase()] ?? 'Europe/London';

/** "2026-12-14 10:00:00" in a time zone → ISO instant. */
export function localToIso(v: unknown, timeZone: string): string | null {
  const m = typeof v === 'string' ? v.match(/^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)/) : null;
  if (!m || m[1].startsWith('0') || m[1] === '1970') return null;
  const asUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  // The zone's offset at that moment, read back through Intl; a second pass settles DST edges.
  const offset = (t: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).formatToParts(new Date(t)).map((x) => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - t;
  };
  let t = asUtc - offset(asUtc);
  t = asUtc - offset(t);
  return new Date(t).toISOString();
}

const HOME_NATIONS: Record<string, string> = { 'gb-eng': 'England', 'gb-sct': 'Scotland', 'gb-wls': 'Wales', 'gb-nir': 'Northern Ireland' };
const REGION_FIX: Record<string, string> = { HK: 'Hong Kong', MO: 'Macau' };
let regions: Intl.DisplayNames | null = null;

/** A player's country as a name ("England", "Thailand"), like the other services give it. */
export function countryName(p: Row): string | null {
  const code = str(p.countryCode)?.toLowerCase();
  if (code && HOME_NATIONS[code]) return HOME_NATIONS[code];
  if (code && /^[a-z]{2}$/.test(code)) {
    const up = code.toUpperCase();
    if (REGION_FIX[up]) return REGION_FIX[up];
    try { regions ??= new Intl.DisplayNames(['en'], { type: 'region' }); const n = regions.of(up); if (n && n !== up) return n; } catch { /* fall through */ }
  }
  return str(p.country);
}

export function playerName(p: Row): string | null {
  const first = str(p.customFirstName) ?? str(p.firstName);
  const last = str(p.customSurname) ?? str(p.surname);
  return [first, last].filter(Boolean).join(' ') || null;
}

export async function wstSeason(season: number): Promise<Row[]> {
  return arr((await getJson(`${TOURNAMENTS}/?season=${season}`)).data);
}

export function toEvent(t: Row): LiveEventIn | null {
  const a = obj(t.attributes);
  const id = str(t.id); const name = str(a.name);
  if (!id || !name || a.published === false) return null;
  const country = str(a.country);
  const info = str(a.informationPage);
  return {
    provider: 'wst', externalId: id, name,
    level: 'professional_tour', tour: 'main', region: /^india$/i.test(country ?? '') ? 'india' : 'global',
    country, city: str(a.city), venue: str(a.venue),
    startsOn: day(str(a.customStartDate) ?? a.startDate), endsOn: day(str(a.customEndDate) ?? a.endDate),
    timezone: tzFor(country), sponsor: null, discipline: 'snooker',
    officialUrl: info ? (info.startsWith('http') ? info : `${SITE}/${info.replace(/^\/+/, '')}`) : null,
    sourceUrl: `${SITE}/matches/${id}`,
  };
}

/**
 * An event's matches as `{ id, key, attributes }`: `id` is WST's match id (null for a draw slot
 * whose match isn't made yet), `key` stays the same once the slot becomes a match.
 * From the draw when WST publishes one, else from the match list.
 */
export async function wstEventMatches(tournamentId: string): Promise<Row[]> {
  const t = obj((await getJson(`${TOURNAMENTS}/${tournamentId}`)).data);
  if (obj(t.attributes).drawContentType === 'json') {
    const rounds = arr(obj(obj((await getJson(`${TOURNAMENTS}/${tournamentId}/draws?format=json`)).data).attributes).rounds);
    const out: Row[] = [];
    for (const r of rounds) {
      for (const d of arr(r.matches)) {
        const m = obj(d.match);
        const id = str(m.matchID) ?? str(d.matchID);
        out.push({
          id, key: str(d.drawID) ?? id,
          attributes: {
            name: `${str(d.player1Name) ?? ''} vs ${str(d.player2Name) ?? ''}`, status: 'Scheduled',
            startDateTime: d.fixtureDate, numberOfFrames: d.frames, fixtureNumber: d.tournamentMatchNumber,
            ...m,
            round: str(m.round) ?? str(r.roundName),
            homePlayerID: str(m.homePlayerID) ?? str(d.homePlayerID), awayPlayerID: str(m.awayPlayerID) ?? str(d.awayPlayerID),
            winningPlayerID: str(m.winningPlayerID) ?? str(d.winningPlayerID),
            homePlayer: d.homePlayer, awayPlayer: d.awayPlayer,
          },
        });
      }
    }
    if (out.length) return out;
  }
  return (await wstMatches(tournamentId)).map((r) => ({ ...r, key: r.id }));
}

/** Every match of an event, following the pages. Matches without a start time aren't listed. */
export async function wstMatches(tournamentId: string): Promise<Row[]> {
  const out: Row[] = [];
  let url: string | null = `${MATCHES}/?filter=${encodeURIComponent(`tournamentID:eq:${tournamentId}`)}`;
  for (let page = 0; url && page < 10; page++) {
    const body = await getJson(url);
    out.push(...arr(body.data));
    const next = str(obj(body.links).next);
    url = next && next !== url && next.startsWith(MATCHES) ? next : null;
  }
  return out;
}

function status(a: Row): MatchStatus {
  const s = String(a.status ?? '').toLowerCase();
  const meta = String(a.statusMeta ?? '').toUpperCase();
  if (s === 'completed' || s === 'finished') return 'finished';
  if (s === 'walkover') return 'walkover';
  if (s === 'cancelled' || s === 'postponed') return 'cancelled';
  if (s === 'suspended' || ((s === 'live' || s === 'interval') && /INTERVAL/.test(meta))) return 'on_break';
  if (s === 'live' || s === 'in progress') return 'live';
  return 'scheduled';
}

/** Rounds in playing order: by the lowest match number in each (Round 1 first, Final last). */
export function toRounds(rows: Row[]): RoundInfo[] {
  const first = new Map<string, { n: number; bestOf: number | null }>();
  for (const r of rows) {
    const a = obj(r.attributes);
    const name = str(a.round); if (!name) continue;
    const n = num(a.fixtureNumber) ?? Number.MAX_SAFE_INTEGER;
    const cur = first.get(name);
    if (!cur || n < cur.n) first.set(name, { n, bestOf: num(a.numberOfFrames) ?? cur?.bestOf ?? null });
  }
  return [...first.entries()].sort((x, y) => x[1].n - y[1].n).map(([name, v], i) => ({ no: i + 1, name, bestOf: v.bestOf }));
}

export function toMatch(r: Row, rounds: Map<string, RoundInfo>, timeZone: string): LiveMatchIn | null {
  const id = str(r.id); const key = str(r.key) ?? id; const a = obj(r.attributes);
  if (!key || a.published === false) return null;
  const home = obj(a.homePlayer); const away = obj(a.awayPlayer);
  const p1 = str(a.homePlayerID); const p2 = str(a.awayPlayerID);
  // "Chris Wakelin vs Chatchapong Nasa"; a side without a player ("Winner of Match 5") stays empty.
  const [n1, n2] = (str(a.name) ?? '').split(/\s+vs\.?\s+/i);
  const st = status(a);
  const s1 = num(a.homePlayerScore); const s2 = num(a.awayPlayerScore);
  const w = str(a.winningPlayerID);
  const winner: 1 | 2 | null = w && w === p1 ? 1 : w && w === p2 ? 2
    : st === 'finished' && s1 !== null && s2 !== null && s1 !== s2 ? (s1 > s2 ? 1 : 2) : null;
  const round = str(a.round);
  const rd = round ? rounds.get(round) : undefined;
  const at = localToIso(a.startDateTime, timeZone);
  return {
    externalId: key, roundNo: rd?.no ?? null, roundName: round, matchNo: num(a.fixtureNumber), bestOf: num(a.numberOfFrames) ?? rd?.bestOf ?? null,
    p1Id: p1, p2Id: p2,
    p1Name: p1 ? playerName(home) ?? (n1?.trim() || null) : null, p2Name: p2 ? playerName(away) ?? (n2?.trim() || null) : null,
    p1Country: p1 ? countryName(home) : null, p2Country: p2 ? countryName(away) : null,
    score1: p1 || p2 ? s1 : null, score2: p1 || p2 ? s2 : null, winner,
    frames: null, status: st,
    scheduledAt: at, estimated: false,
    startedAt: st !== 'scheduled' ? at : null, endedAt: null,
    tableNo: null, session: null, note: null,
    liveUrl: id ? `${SITE}/match-centre/${id}` : null, detailsUrl: id ? `${SITE}/match-centre/${id}` : null, videoUrl: null,
    sourceModAt: null,
  };
}

const FRAMES_QUERY = `query ($matchId: ID!) { matchStatus(matchId: $matchId) {
  matchHistory { frames { frameNumber homePlayerPoints awayPlayerPoints homePlayerFiftyPlusBreaks awayPlayerFiftyPlusBreaks } }
  homePlayerFrames awayPlayerFrames status statusMeta } }`;

/** Frame-by-frame points of one match, with each player's best 50+ break in the frame. */
export async function wstFrames(matchId: string): Promise<{ frames: Frame[]; score1: number | null; score2: number | null } | null> {
  const res = await fetch(GRAPH, {
    method: 'POST', headers: { ...HEADERS, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: FRAMES_QUERY, variables: { matchId } }),
    signal: AbortSignal.timeout(20_000), cache: 'no-store',
  });
  if (!res.ok) throw new Error(`WST graph ${res.status}`);
  const s = obj(obj(obj(await res.json()).data).matchStatus);
  if (!Object.keys(s).length) return null;
  const brk = (v: unknown) => { const n = num(v); return n && n >= 50 && n <= 155 ? [n] : []; };
  const frames = arr(obj(s.matchHistory).frames)
    .sort((x, y) => (num(x.frameNumber) ?? 0) - (num(y.frameNumber) ?? 0))
    .map((f) => ({ p1: num(f.homePlayerPoints) ?? 0, p2: num(f.awayPlayerPoints) ?? 0, breaks1: brk(f.homePlayerFiftyPlusBreaks), breaks2: brk(f.awayPlayerFiftyPlusBreaks) }))
    .filter((f) => f.p1 > 0 || f.p2 > 0);
  return { frames, score1: num(s.homePlayerFrames), score2: num(s.awayPlayerFrames) };
}
