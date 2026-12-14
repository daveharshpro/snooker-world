/** Sorts videos into the Videos tabs from their title, length and live state. */

export const VIDEO_CATEGORIES = ['live', 'highlights', 'full', 'interviews', 'coaching', 'shorts'] as const;
export type VideoCategory = (typeof VIDEO_CATEGORIES)[number] | 'other';
export type LiveState = 'live' | 'upcoming' | 'none';

/** "PT1H2M3S" → 3723 */
export function isoSeconds(d: string | undefined | null): number | null {
  const m = d ? /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d) : null;
  if (!m) return null;
  const [, days, h, min, s] = m.map((x) => Number(x ?? 0));
  return days * 86400 + h * 3600 + min * 60 + s;
}

const LIVE = /\b(watch live|live stream|livestream|live:|live \||live now)\b|🔴|\blive\b(?= ?[|-])/i;
const HIGHLIGHTS = /highlight|best (shots|moments|of)|top \d+|\d+ (top|best|super|great)|shots?\b|\b147\b|maximum|centur(y|ies)|\d+ break\b|moments|funny|takes on|\bwins\b|shocked|makes it look|clearance|fluke|great escape|amazing|incredible|stunning|brilliant|unbelievable|crazy|wow|🤯|😮|🔥/i;
const FULL = /full (match|frame|session|final)|whole match|complete match/i;
const MATCHUP = /\s(v|vs|vs\.)\s/i;
const ROUND = /\b(final|semi|quarter|round|last (16|32|64)|sf-?\d|qf-?\d|r\d|t ?\d|frame \d+|table[ -]*(one|two|three|\d)|day[ -]*\d)\b/i;
const TALK = /interview|press conference|podcast|episode|\bep\.? ?\d|reacts?|reaction|reflects?|questions|ask me|pulls no punches|speaks|talks?\b|chat|q ?& ?a|preview|review|analysis|says|said|documentary|behind the scenes|vlog|news/i;
const COACH = /coach|coaching|lesson|technique|tutorial|how to|practi[cs]e|drill|tips?\b|training|cueing|stance|aiming|masterclass/i;

export function videoCategory(v: { title: string; seconds: number | null; live: LiveState; group?: string }): VideoCategory {
  const t = v.title;
  if (v.live !== 'none') return 'live';
  if (v.seconds !== null && v.seconds <= 75) return 'shorts';
  if (/#shorts?\b/i.test(t) && (v.seconds === null || v.seconds <= 180)) return 'shorts';
  const long = v.seconds !== null && v.seconds >= 45 * 60;
  // A stream that has ended is a recording of the whole session: a full match.
  if (LIVE.test(t)) return long || v.seconds === null || v.seconds === 0 ? (long ? 'full' : 'live') : 'highlights';
  if (v.group === 'coaching' || COACH.test(t)) return 'coaching';
  if (FULL.test(t)) return 'full';
  if (MATCHUP.test(t) && ROUND.test(t) && !HIGHLIGHTS.test(t) && (v.seconds === null || v.seconds >= 20 * 60)) return 'full';
  if (v.seconds !== null && v.seconds >= 50 * 60 && MATCHUP.test(t)) return 'full';
  if (TALK.test(t)) return 'interviews';
  if (long && (ROUND.test(t) || /\b(championship|open|cup|league|masters|classic|tour)\b/i.test(t))) return 'full';
  // "Player name | 2026 Event": a short clip from a tournament.
  if (v.seconds !== null && v.seconds < 20 * 60 && /\|\s*20\d\d\b/.test(t)) return 'highlights';
  if (HIGHLIGHTS.test(t) || MATCHUP.test(t)) return 'highlights';
  return 'other';
}
