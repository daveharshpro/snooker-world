/**
 * Reads tournament details from an official page's text with plain text rules (no AI):
 * event dates, entry deadline, entry fee, level, categories, place and a clean name.
 * Used when a source publishes a tournament; Claude (track job) refines it when configured.
 * Every value is taken only when the text states it near the right words; otherwise it stays empty.
 */
import { INDIAN_STATES } from '../format';

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6,
  jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10,
  nov: 11, november: 11, dec: 12, december: 12,
};
const MON = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DAY = '(\\d{1,2})(?!\\d)\\s*(?:st|nd|rd|th)?';

export interface DateHit { date: string; index: number; end: number }

const iso = (y: number, m: number, d: number) => {
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCDate() === d ? dt.toISOString().slice(0, 10) : null;
};

/** Every date in the text, in order: "20th Dec 2026", "December 3, 2026", "23-10-2026", "9 January" (year inferred). */
export function findDates(text: string, now = new Date()): DateHit[] {
  const hits: DateHit[] = [];
  const add = (date: string | null, index: number, end: number) => {
    if (date && !hits.some((h) => index < h.end && end > h.index)) hits.push({ date, index, end });
  };
  const guessYear = (m: number, d: number) => {
    // A date without a year: the next occurrence within ~10 months, else this year.
    const y = now.getUTCFullYear();
    const cand = new Date(Date.UTC(y, m - 1, d));
    return cand.getTime() < now.getTime() - 60 * 86400_000 ? y + 1 : y;
  };
  // 20th Dec 2026 / 20 December, 2026 / 23 th to 25 th oct, 2026 (range handled by caller)
  for (const m of text.matchAll(new RegExp(`\\b${DAY}\\s*(?:of\\s+)?${MON}\\.?,?\\s*(\\d{4})?`, 'gi'))) {
    const mon = MONTHS[m[2].toLowerCase().slice(0, 3)];
    const d = Number(m[1]);
    add(iso(m[3] ? Number(m[3]) : guessYear(mon, d), mon, d), m.index!, m.index! + m[0].length);
  }
  // December 3, 2026 / Dec 3rd 2026
  for (const m of text.matchAll(new RegExp(`\\b${MON}\\.?\\s+${DAY},?\\s*(\\d{4})?`, 'gi'))) {
    const mon = MONTHS[m[1].toLowerCase().slice(0, 3)];
    const d = Number(m[2]);
    add(iso(m[3] ? Number(m[3]) : guessYear(mon, d), mon, d), m.index!, m.index! + m[0].length);
  }
  // 23-10-2026 / 23/10/2026 / 23.10.2026 (Indian day-first)
  for (const m of text.matchAll(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2})\b/g)) add(iso(Number(m[3]), Number(m[2]), Number(m[1])), m.index!, m.index! + m[0].length);
  // 2026-12-20
  for (const m of text.matchAll(/\b(20\d{2})-(\d{2})-(\d{2})\b/g)) add(iso(Number(m[1]), Number(m[2]), Number(m[3])), m.index!, m.index! + m[0].length);
  return hits.sort((a, b) => a.index - b.index);
}

/** "13-16 November 2026" / "23 th to 25 th oct, 2026": a day range sharing one month. */
function dayRanges(text: string, now: Date): { from: string; to: string; index: number }[] {
  const out: { from: string; to: string; index: number }[] = [];
  for (const m of text.matchAll(new RegExp(`\\b${DAY}\\s*(?:-|–|to|until|till)\\s*${DAY}\\s*(?:of\\s+)?${MON}\\.?,?\\s*(\\d{4})?`, 'gi'))) {
    const mon = MONTHS[m[3].toLowerCase().slice(0, 3)];
    const y = m[4] ? Number(m[4]) : findDates(`${m[2]} ${m[3]}`, now)[0]?.date.slice(0, 4);
    const from = iso(Number(y), mon, Number(m[1])), to = iso(Number(y), mon, Number(m[2]));
    if (from && to && to >= from) out.push({ from, to, index: m.index! });
  }
  return out;
}

const sentences = (text: string) => text.split(/\n+|(?<=[.!?])\s+(?=[A-Z0-9])/).map((s) => s.trim()).filter(Boolean);

/** A headline about a result, not an event announcement. */
export const RESULT_WORDS = /\b(wins?|won|beats?|clinch(es|ed)?|crowned|lifts?|retains?|defeats?|stuns?|loses?|lost|earns?|claims?|makes history|history made|brilliance|powers?|triumphs?|reigns?)\b/i;
/** Not a tournament name at all: notices about a tournament, or bare link labels. */
export function isJunkName(name: string): boolean {
  return /^(online entries|entries|entry form|register|registration|enter now|click here|more|read more|results?|draws?)$/i.test(name.trim())
    || /^(revised|last date|schedule|quota|cut-?off|results?|draws?|playing schedule|list of|notice|circular|updated?|enter|view|click|follow|visit|see|read)\b/i.test(name.trim())
    || name.trim().split(/\s+/).length < 3 && !/\b20\d{2}\b/.test(name);
}
const FOREIGN = /\b(oman|qatar|doha|china|thailand|bangkok|uk|england|english|scotland|wales|ireland|irish|albania|belgi(um|an)|malta|bulgaria|sofia|australia|new zealand|pakistan|iran|uae|dubai|saudi|egypt|germany|austria|vienna|poland|cyprus|hong kong|malaysia|singapore|myanmar|sri lanka|nepal|bahrain|kuwait|brazil|canada|usa|leeds|sheffield|leicester|reading|walsall)\b/i;

export interface RuleRead {
  name: string;
  level: string;
  categories: string[];
  region: 'india' | 'global';
  stateCode: string | null;
  countryCode: string | null;
  city: string | null;
  startsOn: string | null;
  endsOn: string | null;
  closesAt: string | null;   // ISO timestamp (23:59 local when no time is given)
  opensAt: string | null;
  feeAmount: number | null;
  feeCurrency: string | null;
  eligibility: string | null;
  ageCutoff: string | null;
  evidence: Record<string, string>;
}

const DEADLINE = /(last date|closing date|entries close|entry deadline|deadline|entries must be (?:received|submitted)|entries will close|close[sd]? on)/i;
/** When entries start: "entries open on", "registration starts from", "online entry begins", "entries accepted from". */
const OPENS = /(entr(?:y|ies) (?:are |will )?(?:be )?(?:open(?:s|ed)?|start(?:s|ed)?|begins?) (?:on|from)|registrations? (?:will )?(?:be )?(?:opens?|opened|starts?|begins?|commences?)(?: on| from)?|online (?:entr(?:y|ies)|registrations?) (?:will )?(?:opens?|starts?|begins?)|entr(?:y|ies) (?:will be )?(?:accepted|received) from|(?:entry|registration) (?:window|period) (?:opens|starts|begins))/i;
/** An entry period with both ends: "Entries will be accepted from 1 Dec to 15 Dec", "Registration open from 1st to 10th December". */
const ENTRY_RANGE = /(?:entr(?:y|ies)|registrations?)\s+(?:will\s+be\s+|are\s+|is\s+)?(?:accepted\s+|received\s+|open(?:s|ed)?\s+|taken\s+|period\s+|window\s+)?(?:online\s+)?(?:from|between)\b/i;

/** "5:30 pm" / "17:00" just after a date; 23:59 when none is given. */
function clockAfter(s: string, end: number) {
  const time = /^\D{0,12}?(\d{1,2})[:.](\d{2})\s*(am|pm)?/i.exec(s.slice(end, end + 40));
  let hh = 23, mm = 59;
  if (time) { hh = Number(time[1]) % 12 + (/pm/i.test(time[3] ?? '') ? 12 : 0); if (!time[3]) hh = Number(time[1]); mm = Number(time[2]); }
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`;
}
const EVENT = /(will be held|will take place|takes place|to be held|organi[sz]ed from|held at|from|dates?\s*:|venue|championships? (?:in|at))/i;

/** Event dates and deadline from the page text. */
export function readDates(text: string, now = new Date()) {
  const ev: Record<string, string> = {};
  let closesAt: string | null = null, opensAt: string | null = null, startsOn: string | null = null, endsOn: string | null = null;
  for (const s of sentences(text)) {
    const dates = findDates(s, now);
    if (!dates.length) continue;
    // An entry period gives both ends at once.
    if (!opensAt && !closesAt && ENTRY_RANGE.test(s)) {
      const at = s.search(ENTRY_RANGE);
      const after = dates.filter((d) => d.index >= at);
      const range = dayRanges(s.slice(at), now)[0];
      const [o, c] = range ? [range.from, range.to] : after.length >= 2 && after[1].date > after[0].date ? [after[0].date, after[1].date] : [null, null];
      if (o && c) {
        opensAt = `${o}T00:00:00`;
        closesAt = `${c}T${clockAfter(s, after[after.length - 1]?.end ?? s.length)}`;
        ev.opens_at = ev.closes_at = s.slice(0, 300);
        continue;
      }
    }
    if (!closesAt && DEADLINE.test(s)) {
      const dl = s.search(DEADLINE);
      const after = dates.find((d) => d.index >= dl) ?? dates[dates.length - 1];
      closesAt = `${after.date}T${clockAfter(s, after.end)}`;
      ev.closes_at = s.slice(0, 300);
      // "Entries open on 1 Dec and the last date is 15 Dec" in one sentence.
      if (!opensAt && OPENS.test(s)) {
        const oi = s.search(OPENS);
        const o = dates.find((d) => d.index >= oi && d !== after && d.date < after.date);
        if (o) { opensAt = `${o.date}T00:00:00`; ev.opens_at = s.slice(0, 300); }
      }
      continue;
    }
    if (!opensAt && OPENS.test(s)) {
      const oi = s.search(OPENS);
      const o = dates.find((d) => d.index >= oi) ?? dates[0];
      opensAt = `${o.date}T00:00:00`; ev.opens_at = s.slice(0, 300); continue;
    }
    if (!startsOn && EVENT.test(s)) {
      const range = dayRanges(s, now)[0];
      if (range) { startsOn = range.from; endsOn = range.to; }
      else if (dates.length >= 2 && dates[1].date >= dates[0].date) { startsOn = dates[0].date; endsOn = dates[1].date; }
      else { startsOn = dates[0].date; }
      ev.starts_on = s.slice(0, 300);
    }
  }
  if (!startsOn) {
    // Any day range in the text, but not the entry period already read above.
    const range = dayRanges(text, now).find((r) => !(opensAt && r.from === opensAt.slice(0, 10)));
    if (range) { startsOn = range.from; endsOn = range.to; ev.starts_on = text.slice(Math.max(0, range.index - 80), range.index + 60); }
  }
  // The deadline can't be after the event starts; drop a misread.
  if (closesAt && startsOn && closesAt.slice(0, 10) > (endsOn ?? startsOn)) { closesAt = null; delete ev.closes_at; }
  // Nor can entries open after they close, or after the event has started.
  if (opensAt && ((closesAt && opensAt >= closesAt) || (startsOn && opensAt.slice(0, 10) > startsOn))) { opensAt = null; delete ev.opens_at; }
  return { startsOn, endsOn, closesAt, opensAt, evidence: ev };
}

export function readFee(text: string): { amount: number; currency: string; quote: string } | null {
  const m = /(entry fees?|registration fees?|entry fee per|fee)\s*:?[\s\S]{0,80}?(Rs\.?|INR|₹|£|€|US\$|\$|AUD|NZ\$)\s?([\d,]+(?:\.\d{1,2})?)/i.exec(text);
  if (!m) return null;
  const cur = /rs|inr|₹/i.test(m[2]) ? 'INR' : m[2] === '£' ? 'GBP' : m[2] === '€' ? 'EUR' : /nz/i.test(m[2]) ? 'NZD' : /aud/i.test(m[2]) ? 'AUD' : 'USD';
  const amount = Number(m[3].replace(/,/g, ''));
  return amount > 0 && amount < 1_000_000 ? { amount, currency: cur, quote: text.slice(m.index, m.index + m[0].length + 60) } : null;
}

export function readCategories(text: string): string[] {
  const c = new Set<string>();
  if (/\b(junior|sub[- ]?junior|u-?1[0-9]|u-?2[01]|under[- ]?(1[0-9]|2[01])|boys|girls|youth)\b/i.test(text)) c.add('junior');
  if (/\b(women|women's|ladies|girls)\b/i.test(text)) c.add('women');
  if (/\b(seniors? tour|world seniors|over[- ]?(40|50|60)|super seniors|seniors championship)\b/i.test(text)) c.add('seniors');
  if (/\bmasters\b/i.test(text)) c.add('masters');
  if (/\b(disability|para|wheelchair|wdbs)\b/i.test(text)) c.add('para');
  if (/\b(men|men's|senior (?:billiards|snooker|men))\b/i.test(text) || (/\bopen\b/i.test(text) && !/\bwomen'?s open\b/i.test(text)) || !c.size) c.add('open');
  return [...c];
}

/** Event level from the name and source: biggest match wins. */
export function readLevel(name: string, sourceSlug: string, region: 'india' | 'global'): string {
  const s = `${name} ${sourceSlug}`;
  if (/\bq[- ]?school\b|\bq tour\b/i.test(s)) return 'q_school';
  if (/\b(world snooker tour|wst|ranking event|championship league)\b/i.test(name) || /^wst$/.test(sourceSlug)) return 'professional_tour';
  if (/\bworld (seniors|women'?s|disability)\b/i.test(name)) return 'amateur_open';
  if (/\b(world|ibsf|wsf|international championship|world cup)\b/i.test(name)) return 'world';
  if (/\b(asian|acbs|asia[- ]pacific|apsbf)\b/i.test(name)) return 'asian';
  if (/\b(state ranking|state championship|state level|inter[- ]district)\b/i.test(s)) return 'state';
  if (/\bdistrict\b/i.test(s)) return 'district';
  if (/\bnational(s)?\b/i.test(name) || /^(bsfi)$/.test(sourceSlug)) return 'national';
  if (/\b(european|pan american|oceania|african|ebsa|pabsa)\b/i.test(name)) return 'world';
  if (/\b(english (junior|seniors|amateur) tour|english .* championship)\b/i.test(name) || sourceSlug === 'epsb') return 'national';
  if (/\b(open|classic|cup|invitational|shoot ?out)\b/i.test(name)) return 'amateur_open';
  return region === 'india' ? 'amateur_open' : 'amateur_open';
}

const CITIES: Record<string, string> = {
  bengaluru: 'IN-KA', bangalore: 'IN-KA', mysuru: 'IN-KA', mumbai: 'IN-MH', pune: 'IN-MH', nagpur: 'IN-MH', chennai: 'IN-TN', coimbatore: 'IN-TN',
  hyderabad: 'IN-TG', kolkata: 'IN-WB', delhi: 'IN-DL', 'new delhi': 'IN-DL', indore: 'IN-MP', bhopal: 'IN-MP', jaipur: 'IN-RJ', jodhpur: 'IN-RJ',
  bhilwara: 'IN-RJ', ahmedabad: 'IN-GJ', surat: 'IN-GJ', chandigarh: 'IN-CH', ludhiana: 'IN-PB', amritsar: 'IN-PB', lucknow: 'IN-UP', kanpur: 'IN-UP',
  noida: 'IN-UP', gurugram: 'IN-HR', goa: 'IN-GA', panaji: 'IN-GA', kochi: 'IN-KL', thiruvananthapuram: 'IN-KL', guwahati: 'IN-AS', bhubaneswar: 'IN-OR',
  patna: 'IN-BR', ranchi: 'IN-JH', raipur: 'IN-CT', dehradun: 'IN-UK', shimla: 'IN-HP', srinagar: 'IN-JK', jammu: 'IN-JK', visakhapatnam: 'IN-AP',
};

export function readPlace(text: string, sourceState: string | null): { stateCode: string | null; city: string | null; india: boolean } {
  const lower = text.toLowerCase();
  // The city mentioned first wins (the name comes first, then the sentence giving the dates/venue).
  const cities = Object.entries(CITIES).map(([city, code]) => ({ city, code, at: lower.search(new RegExp(`\\b${city}\\b`)) }))
    .filter((c) => c.at >= 0).sort((a, b) => a.at - b.at);
  if (cities[0]) return { stateCode: cities[0].code, city: cities[0].city.replace(/\b\w/g, (c) => c.toUpperCase()), india: true };
  for (const [code, name] of Object.entries(INDIAN_STATES)) {
    if (new RegExp(`\\b${name.toLowerCase().replace('&', '(&|and)')}\\b`).test(lower)) return { stateCode: code, city: null, india: true };
  }
  return { stateCode: sourceState, city: null, india: !!sourceState || /\b(india|bsfi)\b/i.test(text) };
}

function decodeEntitiesLite(s: string): string {
  return s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&ndash;/g, '–').replace(/&mdash;/g, '—');
}

/** A readable tournament name from a notice title or a SnookerScores link. */
export function cleanName(rawTitle: string, url: string): string {
  const title = decodeEntitiesLite(rawTitle).replace(/\u00a0/g, ' ');
  let name = title;
  const fromLink = /snookerscores\.net\/(?:tournament-manager|events)\/([^/?#]+)/.exec(url)?.[1];
  // A headline ("Lam Lifts Q Tour Title…") pointing to an entry link: name it after the link.
  if (fromLink && (/\s[–-]\s/.test(title) || /\b(wins?|lifts?|claims?|earns?|beats?|crowned|history|update|rankings?)\b/i.test(name))) {
    const season = /(20\d{2})(\d{2})(?!\d)/.exec(fromLink) ?? /(20\d{2})-?(20\d{2})/.exec(fromLink);
    const words = fromLink.replace(/^(20\d{2})(20\d{2}|\d{2})-?/, '').replace(/-day-\d+$/, '').split('-')
      .map((w) => (/^(q|wsf|wdbs|uk|wpbsa|epsb)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)));
    name = words.join(' ') + (season ? ` ${season[1]}/${season[2].slice(-2)}` : '');
  }
  return name
    .replace(/\s*[|–-]\s*(enter now!?|entries? (now )?open!?|tournament information|entry now open|entry deadline.*|enter here|registration open)\s*$/i, '')
    .replace(/\s*\|\s*/g, ' – ')
    .replace(/\s{2,}/g, ' ').trim()
    .slice(0, 200);
}

/** Read everything the rules can from one notice. */
export function readNotice(input: { title: string; url: string; text: string; sourceSlug: string; sourceRegion: 'india' | 'global'; sourceState: string | null; now?: Date }): RuleRead {
  const now = input.now ?? new Date();
  const name = cleanName(input.title, input.url);
  const head = `${name}\n${input.text.slice(0, 20_000)}`;
  const d = readDates(head, now);
  const venueLine = /(venue|will be (?:held|organi[sz]ed) at|at the)\s*:?[^.\n]{0,120}/i.exec(input.text)?.[0] ?? '';
  const place = readPlace(`${name} \n ${d.evidence.starts_on ?? ''} \n ${venueLine}`, input.sourceState);
  // A worldwide source's event is Indian only when its own name/venue text places it in India.
  const region: 'india' | 'global' = input.sourceRegion === 'india'
    ? (FOREIGN.test(name) ? 'global' : 'india')
    : (place.city || place.stateCode) && !FOREIGN.test(`${name} ${d.evidence.starts_on ?? ''}`) ? 'india' : 'global';
  const fee = readFee(input.text);
  const cutoff = /born on or after\s+(\d{1,2}[/.-]\d{1,2}[/.-]20\d{2}|[^.]{0,30}20\d{2})/i.exec(input.text);
  const ageCutoff = cutoff ? findDates(cutoff[1], now)[0]?.date ?? null : null;
  const elig = /(eligib[^.\n]{0,200}\.|open to [^.\n]{0,200}\.|born on or after[^.\n]{0,160}\.)/i.exec(input.text)?.[0] ?? null;
  const evidence: Record<string, string> = { ...d.evidence };
  if (fee) evidence.entry_fee = fee.quote;
  return {
    name,
    level: readLevel(name, input.sourceSlug, region),
    categories: readCategories(`${name} ${sentences(input.text).filter((s) => /categor|events? (?:are|:)|open entr|open to|eligib/i.test(s)).join(' ').slice(0, 3000)}`),
    region,
    stateCode: region === 'india' ? place.stateCode : null,
    countryCode: region === 'india' ? 'IN' : null,
    city: region === 'india' ? place.city : null,
    startsOn: d.startsOn, endsOn: d.endsOn, closesAt: d.closesAt, opensAt: d.opensAt,
    feeAmount: fee?.amount ?? null, feeCurrency: fee?.currency ?? null,
    eligibility: elig ? elig.slice(0, 280) : null,
    ageCutoff,
    evidence,
  };
}
