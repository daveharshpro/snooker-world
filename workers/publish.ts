/**
 * Publishes a tournament straight from its source (no admin step): reads the official page,
 * fills in what the text states (dates, deadline, fee, level, place, categories, documents,
 * poster, registration link) and makes it live, labelled with its source. A tournament the
 * site already lists under the same name is dropped as a duplicate. When Claude is set up,
 * the track job refines the details afterwards.
 */
import { db, withActor } from '../src/lib/db';
import { politeFetch, htmlToText, extractLinks } from './fetcher';
import { readNotice, RESULT_WORDS, isJunkName } from '../src/lib/tracking/rules';
import { findDocumentLinks, pageImage } from '../src/lib/documents';

const NUM: Record<string, string> = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10' };
const digits = (s: string) => s.toLowerCase().replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g, (w) => NUM[w]);
const norm = (s: string) => digits(s).replace(/\b(the|of|and|&)\b/g, '').replace(/championships/g, 'championship').replace(/[^a-z0-9]+/g, '');

/** The page's own entry link: SnookerScores entry/event pages, or a "register / entry form / enter" link on the same site. */
function entryLink(html: string, pageUrl: string): string | null {
  const host = new URL(pageUrl).hostname.replace(/^www\./, '');
  const links = extractLinks(html, pageUrl).filter((l) => /^https:\/\//.test(l.url));
  const ss = links.find((l) => /snookerscores\.net\/(tournament-manager|events)\/[^/]+/.test(l.url) && /\b(enter|entry|entries|register)\b/i.test(l.text))
    ?? links.find((l) => /snookerscores\.net\/(tournament-manager|events)\/[^/]+\/?$/.test(l.url));
  if (ss) return ss.url;
  const own = links.find((l) => new URL(l.url).hostname.replace(/^www\./, '').endsWith(host)
    && /\b(register|registration|entry form|enter now|apply|player registration)\b/i.test(l.text));
  return own?.url ?? null;
}

export async function publishTournament(id: string, opts: { title?: string; publishedAt?: Date | null } = {}): Promise<'published' | 'duplicate' | 'missing'> {
  const sql = db();
  const [t] = await sql<{ id: string; name_original: string; official_url: string | null; source_slug: string; source_region: 'india' | 'global';
    source_state: string | null; source_id: string; announced_at: Date | null }[]>`
    SELECT t.id, t.name_original, t.official_url, s.slug AS source_slug, s.region::text AS source_region, s.state_code AS source_state,
           s.id AS source_id, t.announced_at
      FROM tournaments t JOIN sources s ON s.id = t.source_id WHERE t.id = ${id}`;
  if (!t) return 'missing';
  const windows = await sql<{ id: string; source_url: string }[]>`SELECT id, source_url FROM registration_windows WHERE tournament_id = ${id} ORDER BY created_at`;
  const url = windows[0]?.source_url ?? t.official_url;
  if (!url) return 'missing';

  // 1. Read the page (SnookerScores event pages refuse automated reading; the title still counts).
  let html = '', text = '', finalUrl = url;
  if (!/snookerscores\.net/.test(new URL(url).hostname)) {
    const res = await politeFetch(url, t.source_id, 2, 20_000);
    if (res.ok) { html = res.text; finalUrl = res.finalUrl; text = htmlToText(html); }
  }
  const title = opts.title ?? t.name_original;
  // A listing page with several events: read only the part that follows this event's name.
  const at = text.toLowerCase().indexOf(title.toLowerCase().slice(0, 40));
  const section = at > 200 ? text.slice(at, at + 6000) : text;
  const r = readNotice({ title, url, text: section, sourceSlug: t.source_slug, sourceRegion: t.source_region, sourceState: t.source_state });

  // 2. Already listed (same name, or the same official page)? Keep the first one.
  // A results headline or a bare label isn't a tournament: keep it off the page.
  if (isJunkName(r.name) || (RESULT_WORDS.test(r.name) && !/snookerscores\.net/.test(url))) {
    await withActor(null, 'not a tournament announcement', async (tx) => {
      await tx`UPDATE registration_windows SET verify_status = 'rejected', review_note = 'Not an event announcement' WHERE tournament_id = ${id}`;
      await tx`UPDATE tournaments SET verify_status = 'rejected', review_note = ${'Not an event announcement: ' + r.name} WHERE id = ${id}`;
    });
    return 'duplicate';
  }
  // Same name; or the same name apart from the year/season, for an event that isn't over yet.
  const others = await sql<{ id: string; name_original: string; official_url: string | null; source_id: string | null; starts_on: Date | null; level: string }[]>`
    SELECT id, name_original, official_url, source_id, starts_on, level::text FROM tournaments
     WHERE id <> ${id} AND verify_status = 'verified'
       AND (COALESCE(ends_on, starts_on) IS NULL OR COALESCE(ends_on, starts_on) >= current_date - 30)`;
  const noYear = (s: string) => norm(s.replace(/\b20\d{2}(\s*[/-]\s*\d{2,4})?\b/g, ''));
  // Word sets without years and filler: "World Seniors Event 5" is inside "World Seniors Tour 2026/27 – Event 5".
  const words = (s: string) => new Set(digits(s).replace(/\b20\d{2}(\s*[/-]\s*\d{2,4})?\b/g, ' ').replace(/championships/g, 'championship')
    .split(/[^a-z0-9]+/).filter((w) => w && !['the', 'of', 'and', 'tour', 'in', 'at', 'for', 'europe'].includes(w)));
  const inside = (a: Set<string>, b: Set<string>) => a.size >= 3 && [...a].every((w) => b.has(w));
  const prefix = (a: string, b: string) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
  const dup = others.filter((o) => !isJunkName(o.name_original)).find((o) => norm(o.name_original) === norm(r.name) || (noYear(o.name_original).length > 8 && noYear(o.name_original) === noYear(r.name))
    || (!!o.official_url && o.official_url === url && at <= 200)
    || inside(words(r.name), words(o.name_original)) || inside(words(o.name_original), words(r.name))
    || (o.source_id === t.source_id && !!r.startsOn && !!o.starts_on && o.starts_on.toISOString().slice(0, 10) === r.startsOn && o.level === r.level
        && prefix(norm(o.name_original), norm(r.name)) >= 12));
  // Keep whichever listing knows more: if this one has dates and the other doesn't, the other goes.
  if (dup) {
    const [mine] = await sql<{ has: boolean }[]>`SELECT (starts_on IS NOT NULL) AS has FROM tournaments WHERE id = ${id}`;
    if ((mine?.has || r.startsOn) && !dup.starts_on) {
      await withActor(null, 'duplicate of a listing with more details', async (tx) => {
        await tx`UPDATE registration_windows SET verify_status = 'rejected', review_note = ${'Duplicate of ' + id} WHERE tournament_id = ${dup.id}`;
        await tx`UPDATE tournaments SET verify_status = 'rejected', review_note = ${'Duplicate of ' + id} WHERE id = ${dup.id}`;
      });
    }
  }
  if (dup && !((await sql`SELECT 1 FROM tournaments WHERE id = ${dup.id} AND verify_status = 'rejected'`).length)) {
    // The listing already there keeps its place; anything it lacks is filled in from this one
    // (e.g. a season schedule giving dates for events whose own pages can't be read).
    const tzDup = r.region === 'india' ? 'Asia/Kolkata' : 'Europe/London';
    await withActor(null, 'details added from another source', async (tx) => {
      await tx`UPDATE tournaments SET starts_on = COALESCE(starts_on, ${r.startsOn}::date),
                 ends_on = CASE WHEN starts_on IS NULL THEN ${r.endsOn}::date ELSE ends_on END,
                 city = COALESCE(city, ${r.city}), state_code = COALESCE(state_code, ${r.stateCode})
               WHERE id = ${dup.id}`;
      await tx`UPDATE registration_windows SET closes_at = COALESCE(closes_at, ${r.closesAt}::timestamp AT TIME ZONE ${tzDup}),
                 opens_at = CASE WHEN opens_at IS NULL AND ${r.opensAt}::timestamp IS NOT NULL
                                  AND (${r.opensAt}::timestamp AT TIME ZONE ${tzDup}) < COALESCE(closes_at, ${r.closesAt}::timestamp AT TIME ZONE ${tzDup}, 'infinity'::timestamptz)
                                 THEN ${r.opensAt}::timestamp AT TIME ZONE ${tzDup} ELSE opens_at END,
                 entry_fee_amount = COALESCE(entry_fee_amount, ${r.feeAmount}::numeric),
                 entry_fee_currency = CASE WHEN entry_fee_amount IS NULL THEN ${r.feeCurrency} ELSE entry_fee_currency END
               WHERE tournament_id = ${dup.id} AND verify_status = 'verified'`;
    });
    await withActor(null, 'duplicate of a listed tournament', async (tx) => {
      await tx`UPDATE registration_windows SET verify_status = 'rejected', review_note = ${'Duplicate of ' + dup.id} WHERE tournament_id = ${id}`;
      await tx`UPDATE tournaments SET verify_status = 'rejected', review_note = ${'Duplicate of ' + dup.id} WHERE id = ${id}`;
    });
    return 'duplicate';
  }

  const tz = r.region === 'india' ? 'Asia/Kolkata' : 'Europe/London';
  const register = html ? entryLink(html, finalUrl) : /snookerscores\.net\/(tournament-manager|events)\//.test(url) ? url : null;
  const image = html ? pageImage(html, finalUrl) : null;
  const evidence = Object.entries(r.evidence).map(([k, v]) => `${k}: “${v.replace(/\s+/g, ' ').slice(0, 220)}”`).join('\n') || null;
  const announced = t.announced_at ?? opts.publishedAt ?? null;
  const slug = `${r.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70)}-${id.slice(0, 6)}`;

  await withActor(null, 'published from source', async (tx) => {
    await tx`
      UPDATE tournaments SET name_original = ${r.name}, slug = ${slug}, level = ${r.level}::event_level_t,
             categories = ${r.categories}::category_t[], region = ${r.region}::region_t, country_code = ${r.countryCode},
             state_code = CASE WHEN ${r.region} = 'india' THEN COALESCE(${r.stateCode}, state_code) END,
             city = CASE WHEN ${r.region} = 'india' THEN COALESCE(${r.city}, city) END,
             starts_on = COALESCE(${r.startsOn}::date, starts_on),
             ends_on = CASE WHEN ${r.startsOn}::date IS NOT NULL THEN ${r.endsOn}::date ELSE ends_on END,
             timezone = ${tz}, official_url = COALESCE(official_url, ${finalUrl}), image_url = COALESCE(image_url, ${image}),
             verify_status = 'verified', verified_at = now(), read_method = 'rules', announced_at = ${announced},
             review_note = ${evidence}, updated_at = now()
       WHERE id = ${id}`;
    for (const w of windows) {
      await tx`
        UPDATE registration_windows SET categories = ${r.categories}::category_t[],
               opens_at = COALESCE(${r.opensAt}::timestamp AT TIME ZONE ${tz}, opens_at),
               closes_at = COALESCE(${r.closesAt}::timestamp AT TIME ZONE ${tz}, closes_at),
               entry_fee_amount = CASE WHEN ${r.feeAmount}::numeric IS NULL THEN entry_fee_amount ELSE ${r.feeAmount}::numeric END,
               entry_fee_currency = CASE WHEN ${r.feeAmount}::numeric IS NULL THEN entry_fee_currency ELSE ${r.feeCurrency} END,
               age_cutoff_date = COALESCE(${r.ageCutoff}::date, age_cutoff_date),
               eligibility_original = COALESCE(eligibility_original, ${r.eligibility}), eligibility_lang = COALESCE(eligibility_lang, 'en'),
               registration_url = COALESCE(registration_url, ${register}),
               source_published_at = COALESCE(source_published_at, ${announced}),
               verify_status = 'verified', verified_method = 'source', verified_at = now(), last_checked_at = now(),
               review_note = ${evidence}
         WHERE id = ${w.id}`;
    }
    // 3. Documents linked from the official page go live with it.
    if (html) for (const d of findDocumentLinks(html, finalUrl)) {
      await tx`
        INSERT INTO tournament_documents (tournament_id, kind, title, url, file_type, status, found_on)
        VALUES (${id}, ${d.kind}::doc_kind_t, ${d.title}, ${d.url}, ${d.fileType}, 'approved', ${finalUrl})
        ON CONFLICT (tournament_id, url) DO NOTHING`;
    }
  });
  return 'published';
}

/** Re-read every tournament published from a source (after the reading rules change). */
export async function republishAll() {
  const rows = await db()<{ id: string; title: string }[]>`
    SELECT t.id, w.title FROM tournaments t
      JOIN LATERAL (SELECT i.title_original AS title FROM registration_windows rw
                      LEFT JOIN items i ON i.url = rw.source_url WHERE rw.tournament_id = t.id LIMIT 1) w ON true
     WHERE t.verify_status = 'verified' AND t.read_method = 'rules' ORDER BY t.created_at`;
  const out = { published: 0, duplicate: 0, missing: 0 };
  for (const r of rows) out[await publishTournament(r.id, r.title ? { title: r.title } : {})]++;
  return out;
}

/** Publish everything still waiting from before the admin step was removed. */
export async function publishPending() {
  const sql = db();
  const rows = await sql<{ id: string }[]>`
    SELECT id FROM tournaments WHERE verify_status IN ('pending_review','detected') AND source_id IS NOT NULL ORDER BY created_at`;
  const out = { published: 0, duplicate: 0, missing: 0 };
  for (const r of rows) out[await publishTournament(r.id)]++;
  return out;
}
