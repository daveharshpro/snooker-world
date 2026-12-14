/**
 * CueScore public API (api.cuescore.com, beta): tournaments scored on CueScore,
 * which many clubs, state associations and amateur events use. One request returns
 * a tournament with all its matches and frames. CueScore has no public listing, so
 * tournaments are found through links to cuescore.com/tournament/... on official
 * pages, tournament documents and news.
 */
import { day, iso, num, str, type Frame, type LiveEventIn, type LiveMatchIn, type MatchStatus, type RoundInfo } from './types';

type Row = Record<string, unknown>;
const obj = (v: unknown): Row => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Row) : {});
const arr = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((x): x is Row => !!x && typeof x === 'object') : []);

/** CueScore tournament ids linked from a piece of text or a URL. */
export function cueScoreIds(text: string): string[] {
  return [...new Set([...text.matchAll(/cuescore\.com\/tournament\/[^\s"'<>/]+\/(\d{5,12})/gi)].map((m) => m[1]))];
}

export async function csTournament(id: string): Promise<Row | null> {
  const res = await fetch(`https://api.cuescore.com/tournament/?id=${encodeURIComponent(id)}`, {
    headers: { Accept: 'application/json', 'User-Agent': 'SnookerWorldBot/0.1' }, signal: AbortSignal.timeout(30_000), cache: 'no-store',
  });
  if (!res.ok) throw new Error(`CueScore ${res.status} for tournament ${id}`);
  const d = obj(await res.json());
  return num(d.tournamentId) ? d : null;
}

export const isCueSnooker = (d: Row) => /snooker|billiards/i.test(String(d.discipline ?? ''));

export function csEvent(d: Row): LiveEventIn {
  const owner = obj(d.owner);
  const venue = arr(d.venues)[0] ?? {};
  const country = obj(venue.country).name ?? obj(owner.country).name;
  const alpha = String(obj(venue.country).alpha3 ?? obj(owner.country).alpha3 ?? '');
  const india = alpha === 'IND' || /^india$/i.test(String(country ?? ''));
  const name = String(d.name);
  const level = /\bworld\b|ibsf|asian|acbs/i.test(name) ? 'world' : /national/i.test(name) && india ? 'national' : /state/i.test(name) ? 'state' : /district/i.test(name) ? 'district' : 'amateur_open';
  return {
    provider: 'cuescore', externalId: String(d.tournamentId), name, level, tour: 'amateur',
    region: india ? 'india' : 'global', country: str(country), city: str(venue.placename), venue: str(venue.name),
    startsOn: day(d.starttime), endsOn: day(d.stoptime), timezone: str(d.timezone),
    sponsor: null, discipline: str(d.discipline), officialUrl: null,
    sourceUrl: str(d.url) ?? `https://cuescore.com/tournament/x/${d.tournamentId}`,
  };
}

function status(m: Row): MatchStatus {
  const s = String(m.matchstatus ?? '').toLowerCase();
  if (s === 'finished') return 'finished';
  if (s === 'playing' || s === 'running' || s === 'live') return 'live';
  if (s === 'paused' || s === 'break') return 'on_break';
  if (s === 'walkover' || num(m.penalty)) return 'finished';
  return 'scheduled';
}

const highBreaks = (s: unknown) => String(s ?? '').split(/[,\s]+/).map(Number).filter((n) => n >= 50 && n <= 155);

export function csMatches(d: Row): { matches: LiveMatchIn[]; rounds: RoundInfo[]; owner: string | null } {
  const rounds = new Map<number, RoundInfo>();
  const matches: LiveMatchIn[] = [];
  for (const m of arr(d.matches)) {
    const id = num(m.matchId); if (!id) continue;
    const a = obj(m.playerA); const b = obj(m.playerB);
    const raceTo = num(m.raceTo) ?? num(d.defaultRaceTo);
    const round = num(m.round);
    if (round !== null && !rounds.has(round)) rounds.set(round, { no: round, name: String(m.roundName ?? `Round ${round}`), bestOf: raceTo ? raceTo * 2 - 1 : null });
    const frames: Frame[] = arr(m.frames)
      .map((f) => ({ p1: num(f.pointsA) ?? 0, p2: num(f.pointsB) ?? 0, breaks1: highBreaks(f.highBreaksA), breaks2: highBreaks(f.highBreaksB) }))
      .filter((f) => f.p1 > 0 || f.p2 > 0);
    const st = status(m);
    const s1 = num(m.scoreA); const s2 = num(m.scoreB);
    matches.push({
      externalId: String(id), roundNo: round, roundName: str(m.roundName), matchNo: num(m.matchno), bestOf: raceTo ? raceTo * 2 - 1 : null,
      p1Id: str(a.playerId), p2Id: str(b.playerId), p1Name: str(a.name), p2Name: str(b.name),
      p1Country: str(obj(a.country).name), p2Country: str(obj(b.country).name),
      score1: s1, score2: s2,
      winner: st === 'finished' && s1 !== null && s2 !== null && s1 !== s2 ? (s1 > s2 ? 1 : 2) : null,
      frames: frames.length ? frames : null, status: st,
      scheduledAt: st === 'scheduled' ? iso(m.starttime) : null, estimated: false,
      startedAt: st !== 'scheduled' ? iso(m.starttime) : null, endedAt: st === 'finished' ? iso(m.stoptime) : null,
      tableNo: str(obj(m.table).name) ?? null, session: null, note: str(m.comment),
      liveUrl: str(m.url), detailsUrl: str(m.url), videoUrl: str(m.videoLink), sourceModAt: null,
    });
  }
  return { matches, rounds: [...rounds.values()].sort((x, y) => x.no - y.no), owner: str(obj(d.owner).name) };
}
