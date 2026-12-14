/**
 * snooker.org API (api.snooker.org): the professional tour and the WPBSA amateur
 * tours (Q Tour, seniors, women's). Access needs an "X-Requested-By" value agreed
 * with snooker.org (email webmaster@snooker.org); set it as SNOOKER_ORG_REQUESTED_BY.
 *
 *   ?t=5&s=<season>  events in a season      ?t=6&e=<id>  matches of an event
 *   ?t=7             matches being played    ?t=9&e=<id>  players in an event
 *   ?t=12&e=<id>     rounds, distance and prize money
 */
import { day, iso, num, parseFrames, str, type LiveEventIn, type LiveMatchIn, type MatchStatus, type Prize, type RoundInfo } from './types';

const BASE = 'https://api.snooker.org/';
type Row = Record<string, unknown>;

export const snookerOrgConfigured = () => Boolean(process.env.SNOOKER_ORG_REQUESTED_BY?.trim());

/** The season a date falls in: seasons start in early summer, so Dec 2026 is season 2026. */
export const seasonOf = (d = new Date()) => (d.getUTCMonth() >= 4 ? d.getUTCFullYear() : d.getUTCFullYear() - 1);

export async function soGet(params: Record<string, string | number>): Promise<Row[]> {
  const header = process.env.SNOOKER_ORG_REQUESTED_BY?.trim();
  if (!header) throw new Error('SNOOKER_ORG_REQUESTED_BY is not set');
  const url = BASE + '?' + new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const res = await fetch(url, { headers: { 'X-Requested-By': header, Accept: 'application/json' }, signal: AbortSignal.timeout(20_000), cache: 'no-store' });
  if (!res.ok) throw new Error(`snooker.org ${res.status} for ${url.replace(BASE, '')}`);
  const body = await res.text();
  if (!body.trim()) return [];
  const data = JSON.parse(body) as unknown;
  return (Array.isArray(data) ? data : [data]).filter((x): x is Row => !!x && typeof x === 'object');
}

const TOURS: Record<string, string> = { main: 'main', q: 'q', qtour: 'q', seniors: 'seniors', women: 'women', amateur: 'amateur', other: 'other' };

export function toEvent(e: Row): LiveEventIn | null {
  const id = num(e.ID);
  const name = str(e.Name);
  if (!id || !name) return null;
  const discipline = str(e.Discipline);
  if (discipline && !/snooker/i.test(discipline)) return null;
  const tour = TOURS[String(e.Tour ?? '').toLowerCase()] ?? (str(e.Tour)?.toLowerCase() ?? null);
  const type = String(e.Type ?? '');
  const country = str(e.Country);
  const india = /^india$/i.test(country ?? '');
  const level =
    tour === 'main' ? 'professional_tour'
    : tour === 'q' || /q ?(school|tour)/i.test(name) ? 'q_school'
    : india ? 'national'
    : /world|ibsf|wsf/i.test(name) && !/seniors|women/i.test(name) ? 'world'
    : 'amateur_open';
  return {
    provider: 'snookerorg', externalId: String(id), name,
    level, tour: tour ?? (/qualif/i.test(type) ? 'main' : null), region: india ? 'india' : 'global',
    country, city: str(e.City), venue: str(e.Venue),
    startsOn: day(e.StartDate), endsOn: day(e.EndDate), timezone: null,
    sponsor: str(e.Sponsor), discipline: discipline ?? 'snooker',
    officialUrl: str(e.Url)?.startsWith('http') ? str(e.Url) : null,
    sourceUrl: `https://www.snooker.org/res/index.asp?event=${id}`,
  };
}

export function playerName(p: Row): string | null {
  const first = str(p.FirstName); const middle = str(p.MiddleName); const last = str(p.LastName);
  const team = str(p.TeamName);
  if (!first && !last) return team ?? str(p.ShortName);
  return (p.SurnameFirst ? [last, first, middle] : [first, middle, last]).filter(Boolean).join(' ');
}

function status(m: Row): MatchStatus {
  if (m.Walkover1 || m.Walkover2) return 'walkover';
  if (num(m.WinnerID)) return 'finished';
  if (m.OnBreak) return 'on_break';
  if (num(m.Status) === 1 || (m.Unfinished && (num(m.Score1) || num(m.Score2)))) return 'live';
  if (num(m.Status) === 2) return 'finished';
  return 'scheduled';
}

export function toMatch(m: Row, rounds: Map<number, RoundInfo>, players: Map<string, { name: string; country: string | null }>): LiveMatchIn | null {
  const eventId = num(m.EventID); const round = num(m.Round); const number = num(m.Number);
  if (!eventId || round === null || number === null) return null;
  const p1 = num(m.Player1ID); const p2 = num(m.Player2ID); const w = num(m.WinnerID);
  const pl = (id: number | null) => (id ? players.get(String(id)) : undefined);
  const r = rounds.get(round);
  return {
    externalId: `${round}-${number}`, roundNo: round, roundName: r?.name ?? null, matchNo: number, bestOf: r?.bestOf ?? null,
    p1Id: p1 ? String(p1) : null, p2Id: p2 ? String(p2) : null,
    p1Name: pl(p1)?.name ?? null, p2Name: pl(p2)?.name ?? null,
    p1Country: pl(p1)?.country ?? null, p2Country: pl(p2)?.country ?? null,
    score1: num(m.Score1), score2: num(m.Score2),
    winner: w && w === p1 ? 1 : w && w === p2 ? 2 : null,
    frames: parseFrames(m.FrameScores), status: status(m),
    scheduledAt: iso(m.ScheduledDate), estimated: Boolean(m.Estimated),
    startedAt: iso(m.StartDate), endedAt: iso(m.EndDate),
    tableNo: num(m.TableNo) ? String(m.TableNo) : null, session: str(m.Sessions), note: str(m.Note),
    liveUrl: str(m.LiveUrl), detailsUrl: str(m.DetailsUrl), videoUrl: str(m.VideoURL),
    sourceModAt: iso(m.ModDate),
  };
}

export function toRounds(rows: Row[]): { rounds: RoundInfo[]; prizes: Prize[]; currency: string | null } {
  const rounds: RoundInfo[] = []; const prizes: Prize[] = [];
  let currency: string | null = null;
  for (const r of rows) {
    const no = num(r.Round); const name = str(r.RoundName);
    if (no === null || !name) continue;
    const distance = num(r.Distance);
    rounds.push({ no, name, bestOf: distance && distance > 0 ? distance * 2 - 1 : null });
    const money = num(r.Money);
    currency = str(r.Currency) ?? currency;
    if (money && money > 0) prizes.push({ round: name, money, currency: str(r.Currency) });
  }
  rounds.sort((a, b) => a.no - b.no);
  prizes.sort((a, b) => b.money - a.money);
  return { rounds, prizes, currency };
}
