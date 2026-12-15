/** Shapes shared by the live-score readers (WST, snooker.org, CueScore) and the ingest. */

export type MatchStatus = 'scheduled' | 'live' | 'on_break' | 'finished' | 'walkover' | 'cancelled';

export interface Frame { p1: number; p2: number; breaks1?: number[]; breaks2?: number[] }

export interface LiveEventIn {
  provider: 'snookerorg' | 'cuescore' | 'wst';
  externalId: string;
  name: string;
  level: string | null;
  tour: string | null;
  region: 'india' | 'global';
  country: string | null;
  city: string | null;
  venue: string | null;
  startsOn: string | null;      // YYYY-MM-DD
  endsOn: string | null;
  timezone: string | null;
  sponsor: string | null;
  discipline: string | null;
  officialUrl: string | null;
  sourceUrl: string;
  defendingChampion?: string | null;
}

export interface LiveMatchIn {
  externalId: string;
  roundNo: number | null;
  roundName: string | null;
  matchNo: number | null;
  bestOf: number | null;
  p1Id: string | null;
  p2Id: string | null;
  p1Name: string | null;
  p2Name: string | null;
  p1Country: string | null;
  p2Country: string | null;
  score1: number | null;
  score2: number | null;
  winner: 1 | 2 | null;
  frames: Frame[] | null;
  status: MatchStatus;
  scheduledAt: string | null;   // ISO
  estimated: boolean;
  startedAt: string | null;
  endedAt: string | null;
  tableNo: string | null;
  session: string | null;
  note: string | null;
  liveUrl: string | null;
  detailsUrl: string | null;
  videoUrl: string | null;
  sourceModAt: string | null;
}

export interface Prize { round: string; money: number; currency: string | null }
export interface RoundInfo { no: number; name: string; bestOf: number | null }

/** A date or date-time string from a service, as an ISO string (or null when empty or invalid). */
export function iso(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim() || v.startsWith('0001') || v.startsWith('1900')) return null;
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(v) || !v.includes('T') ? v : `${v}Z`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
export const day = (v: unknown): string | null => iso(v)?.slice(0, 10) ?? null;
export const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' ? String(v) : null);
export const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() && Number.isFinite(Number(v)) ? Number(v) : null);

/**
 * Frame scores written as text, e.g. "72(65)-10, 0-88(51,30); 45-67".
 * Breaks in brackets belong to the score they follow.
 */
export function parseFrames(text: unknown): Frame[] | null {
  if (typeof text !== 'string' || !text.trim()) return null;
  const out: Frame[] = [];
  const re = /(\d{1,3})\s*(?:\(([\d,\s]+)\))?\s*[-–:]\s*(\d{1,3})\s*(?:\(([\d,\s]+)\))?/g;
  const breaks = (b?: string) => (b ? b.split(/[,\s]+/).filter(Boolean).map(Number).filter((n) => n > 0 && n <= 155) : []);
  for (const m of text.matchAll(re)) {
    const p1 = Number(m[1]); const p2 = Number(m[3]);
    if (p1 > 200 || p2 > 200) continue;
    out.push({ p1, p2, breaks1: breaks(m[2]), breaks2: breaks(m[4]) });
  }
  return out.length ? out : null;
}
