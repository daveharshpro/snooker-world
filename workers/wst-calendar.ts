/**
 * Professional tournaments from the official World Snooker Tour calendar
 * (worldsnooker.com/full-calendar/), daily.
 *
 * Every event shown there as in progress or upcoming is created as a tournament, or the
 * existing one is kept up to date: dates, venue, city, country. Each event's own page
 * (/tournaments/<slug>/) adds its photo and the winner's prize, when that page describes
 * the same edition. Changed dates or venues are listed under "Latest updates" on the
 * tournament page, with the calendar as evidence.
 */
import { db, withActor } from '../src/lib/db';
import { politeFetch } from './fetcher';

const CALENDAR = 'https://www.worldsnooker.com/full-calendar/';
const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const TZ: Record<string, string> = {
  GB: 'Europe/London', IE: 'Europe/Dublin', DE: 'Europe/Berlin', BE: 'Europe/Brussels', LV: 'Europe/Riga', MT: 'Europe/Malta',
  AT: 'Europe/Vienna', PL: 'Europe/Warsaw', CN: 'Asia/Shanghai', HK: 'Asia/Hong_Kong', IN: 'Asia/Kolkata', SA: 'Asia/Riyadh',
  BH: 'Asia/Bahrain', TH: 'Asia/Bangkok', AU: 'Australia/Sydney', QA: 'Asia/Qatar', TR: 'Europe/Istanbul', MA: 'Africa/Casablanca',
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#8217;|&rsquo;/g, '’').replace(/&#039;|&#39;/g, "'").replace(/&nbsp;|\s+/g, ' ').trim();

export interface CalendarRow {
  name: string; url: string; startsOn: string; endsOn: string; venue: string | null; city: string | null;
  countryCode: string | null; country: string | null; kind: string; live: boolean; quote: string;
}

/** "14–20 Dec 2026", "29 Mar – 4 Apr 2027", "21 Dec 2026 – 23 Jan 2027", "9 Jan 2027" → ISO dates. */
export function parseRange(s: string): [string, string] | null {
  const parts = s.replace(/\s+/g, ' ').split(/\s*[–—-]\s*/);
  const end = parts[parts.length - 1].match(/^(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})$/);
  if (!end) return null;
  const [ed, em, ey] = [Number(end[1]), MONTHS[end[2].toLowerCase()], Number(end[3])];
  if (!em) return null;
  let sd = ed, sm = em, sy = ey;
  if (parts.length > 1) {
    const st = parts[0].match(/^(\d{1,2})(?: ([A-Za-z]{3})[a-z]*)?(?: (\d{4}))?$/);
    if (!st) return null;
    sd = Number(st[1]); sm = st[2] ? MONTHS[st[2].toLowerCase()] : em; sy = st[3] ? Number(st[3]) : sm > em ? ey - 1 : ey;
    if (!sm) return null;
  }
  const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return [iso(sy, sm, sd), iso(ey, em, ed)];
}

export function parseCalendar(html: string): CalendarRow[] {
  const rows: CalendarRow[] = [];
  for (const m of html.matchAll(/<tr data-t="([^"]*)" class="is-(live|upcoming)">([\s\S]*?)<\/tr>/g)) {
    const cells = [...m[3].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1]);
    if (cells.length < 3) continue;
    const range = parseRange(text(cells[0]));
    const a = cells[1].match(/<a href="(https:\/\/www\.worldsnooker\.com\/tournaments\/[a-z0-9-]+\/)"[^>]*>([\s\S]*?)<\/a>/);
    if (!range || !a) continue;
    const flag = cells[2].match(/flags\/([a-z]{2})(?:-[a-z]+)?\.svg"[^>]*alt="([^"]*)"/);
    const place = text(cells[2]);
    const comma = place.lastIndexOf(',');
    rows.push({
      name: text(a[2]), url: a[1], startsOn: range[0], endsOn: range[1],
      venue: comma > 0 ? place.slice(0, comma).trim() : place || null,
      city: comma > 0 ? place.slice(comma + 1).trim() : null,
      countryCode: flag ? flag[1].toUpperCase() : null, country: flag ? flag[2] : null,
      kind: text(cells[3] ?? '') || m[1], live: m[2] === 'live',
      quote: [text(cells[0]), text(cells[1]), place, text(cells[3] ?? '')].join(' · ').slice(0, 400),
    });
  }
  return rows;
}

/** Photo and winner's prize from an event page, only when its dates are this edition's. */
export function parseEventPage(html: string, row: CalendarRow): { image: string | null; winnerPrize: string | null } {
  const start = html.match(/"startDate":"(\d{4}-\d{2}-\d{2})/)?.[1];
  if (start !== row.startsOn) return { image: null, winnerPrize: null };
  const image = html.match(/"image":"(https:\/\/www\.worldsnooker\.com\/wp-content\/uploads\/[^"]+)"/)?.[1] ?? null;
  const prize = html.match(/winner get\?","acceptedAnswer":\{"@type":"Answer","text":"(£[\d,]+)/)?.[1] ?? null;
  return { image, winnerPrize: prize };
}

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-');

export async function wstCalendarOnce() {
  const sql = db();
  const [src] = await sql<{ id: string }[]>`SELECT id FROM sources WHERE slug = 'wst'`;
  const [org] = await sql<{ id: string }[]>`SELECT id FROM organisations WHERE name = 'World Snooker Tour' LIMIT 1`;
  const page = await politeFetch(CALENDAR, src?.id ?? null);
  if (!page.ok) return { ok: false, error: `calendar ${page.result} ${page.status}` };
  const rows = parseCalendar(page.text);
  if (rows.length === 0) return { ok: false, error: 'no upcoming events found: the calendar layout may have changed' };

  const out = { ok: true, rows: rows.length, added: [] as string[], updated: [] as string[], unchanged: 0 };
  for (const r of rows) {
    await sleep(2000);
    const ev = await politeFetch(r.url, src?.id ?? null);
    const extra = ev.ok ? parseEventPage(ev.text, r) : { image: null, winnerPrize: null };
    const year = r.startsOn.slice(0, 4);
    const name = /\b20\d\d\b/.test(r.name) ? r.name : `${r.name} ${r.endsOn.slice(0, 4) !== year && r.endsOn > `${year}-12-31` ? `${year}/${r.endsOn.slice(2, 4)}` : year}`;
    const region = r.countryCode === 'IN' ? 'india' : 'global';
    // Seasons start in early summer: an event in March 2027 is in season 2026/27.
    const sy = Number(year) - (Number(r.startsOn.slice(5, 7)) < 6 ? 1 : 0);
    const season = `${sy}/${String(sy + 1).slice(2)}`;
    const level = 'professional_tour';

    // This edition already on file: same event page within ±60 days, or a professional event on the same dates.
    const [cur] = await sql<{ id: string; slug: string; starts_on: string; ends_on: string | null; venue: string | null; city: string | null; country_code: string | null; image_url: string | null; read_method: string | null }[]>`
      SELECT id, slug, starts_on::text, ends_on::text, venue, city, country_code, image_url, read_method FROM tournaments
       WHERE verify_status = 'verified'
         AND ((official_url = ${r.url} AND abs(starts_on - ${r.startsOn}::date) <= 60)
              OR (level = 'professional_tour' AND starts_on = ${r.startsOn}::date AND ends_on = ${r.endsOn}::date))
       ORDER BY (official_url = ${r.url}) DESC LIMIT 1`;

    if (!cur) {
      let slug = slugify(name.replace('/', '-'));
      if ((await sql`SELECT 1 FROM tournaments WHERE slug = ${slug}`).length) slug = `${slug}-${r.startsOn.slice(5, 7)}`;
      await withActor(null, 'automatic: new event on the worldsnooker.com calendar', (tx) => tx`
        INSERT INTO tournaments (slug, name_original, season, level, categories, region, country_code, city, venue, organiser_id,
          starts_on, ends_on, timezone, official_url, source_id, verify_status, verified_at, read_method, announced_at,
          image_url, live_scores_url, review_note)
        VALUES (${slug}, ${name}, ${season},
          ${level}, '{open}', ${region}, ${r.countryCode}, ${r.city}, ${r.venue}, ${org?.id ?? null},
          ${r.startsOn}, ${r.endsOn}, ${TZ[r.countryCode ?? ''] ?? 'Europe/London'}, ${r.url}, ${src?.id ?? null},
          'verified', now(), 'calendar', now(), ${extra.image}, 'https://www.wst.tv/matches/',
          ${`${r.kind} event, from the worldsnooker.com calendar.${extra.winnerPrize ? ` Winner ${extra.winnerPrize} (event page).` : ''}`})`);
      out.added.push(name);
      continue;
    }

    // Keep it current. Only tournaments we created by hand or from this calendar are changed here.
    const changes: [string, string | null, string | null][] = [];
    const want: Record<string, string | null> = { starts_on: r.startsOn, ends_on: r.endsOn, venue: r.venue, city: r.city, country_code: r.countryCode };
    const have: Record<string, string | null> = { starts_on: cur.starts_on, ends_on: cur.ends_on, venue: cur.venue, city: cur.city, country_code: cur.country_code };
    for (const f of Object.keys(want)) if (want[f] && want[f] !== have[f]) changes.push([f, have[f], want[f]]);
    const fillImage = !cur.image_url && extra.image;
    if (!changes.length && !fillImage && cur.read_method !== 'admin') { out.unchanged++; continue; }
    if (cur.read_method !== 'admin' && cur.read_method !== 'calendar') { out.unchanged++; continue; }

    await withActor(null, 'automatic: worldsnooker.com calendar', async (tx) => {
      for (const [f, oldV, newV] of changes) {
        await tx`INSERT INTO tournament_updates (tournament_id, field, old_value, new_value, evidence_url, evidence_quote, quote_verified, status, actor)
                 VALUES (${cur.id}, ${f}, ${oldV}, ${newV}, ${CALENDAR}, ${r.quote}, true, 'applied', 'auto')`;
      }
      await tx`UPDATE tournaments SET
                 starts_on = ${r.startsOn}, ends_on = ${r.endsOn}, venue = COALESCE(${r.venue}, venue), city = COALESCE(${r.city}, city),
                 country_code = COALESCE(${r.countryCode}, country_code), official_url = ${r.url},
                 image_url = COALESCE(image_url, ${extra.image}), live_scores_url = COALESCE(live_scores_url, 'https://www.wst.tv/matches/'),
                 tracked_at = now(), updated_at = now(),
                 auto_updated_at = CASE WHEN ${changes.length > 0} THEN now() ELSE auto_updated_at END
               WHERE id = ${cur.id}`;
    });
    if (changes.length || fillImage) out.updated.push(`${name}${changes.length ? `: ${changes.map((c) => c[0]).join(', ')}` : ': photo'}`);
    else out.unchanged++;
  }
  return out;
}
