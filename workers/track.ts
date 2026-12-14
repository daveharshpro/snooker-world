/**
 * Tournament tracking, from announcement until the event is over.
 *
 * For each tournament still in progress, re-reads its official pages, entry notices,
 * registration page and PDF documents. When anything there changed since the last run,
 * Claude extracts the details (with word-for-word quotes) and this job updates the portal:
 *
 *   - Verified tournaments: changed dates, venue, status (postponed/cancelled), deadlines,
 *     fees, age rules, eligibility and registration links are applied straight away, each
 *     logged in tournament_updates with the quote and source, and shown on the page.
 *     A brand-new entry window waits for staff (it needs a first check like any entry).
 *   - Tournaments still in review: every field is filled in for staff to check.
 *   - Documents found on official pages are added (approved when on the organiser's own site).
 *
 * Without Claude credentials the job reports that and changes nothing; the daily re-check
 * then keeps flagging changed pages for staff as before.
 */
import { createHash } from 'node:crypto';
import { db } from '../src/lib/db';
import { findDocumentLinks, pageImage } from '../src/lib/documents';
import { claudeConfigured, extractTournament, type ExtractionT, type SourceInput } from '../src/lib/tracking/extract';
import { htmlToText, politeFetch, robotsAllows, USER_AGENT } from './fetcher';

const MAX_PER_RUN = 25;
const MAX_PDFS = 6;
const MAX_PDF_BYTES = 15 * 1024 * 1024;
const MAX_PAGE_CHARS = 120_000;
const RECHECK_UNCHANGED_DAYS = 7; // re-extract even if nothing looks different, once a week

interface Tour {
  id: string; slug: string; name_original: string; level: string; verify_status: string; region: string;
  starts_on: Date | null; ends_on: Date | null; venue: string | null; city: string | null; country_code: string | null;
  state_code: string | null; event_status: string; categories: string[]; official_url: string | null;
  organiser_id: string | null; source_id: string | null; track_hash: string | null; tracked_at: Date | null; timezone: string;
}
interface Win {
  id: string; categories: string[]; label: string | null; opens_at: Date | null; closes_at: Date | null;
  entry_fee_amount: string | null; entry_fee_currency: string | null; age_min: number | null; age_max: number | null;
  age_cutoff_date: Date | null; eligibility_original: string | null; registration_url: string | null;
  source_url: string; source_id: string; verify_status: string;
}

async function fetchPdf(url: string): Promise<string | null> {
  if (!(await robotsAllows(url))) return null;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/pdf' }, redirect: 'follow', signal: AbortSignal.timeout(30_000) });
    if (!res.ok || !/pdf/i.test(res.headers.get('content-type') ?? '')) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > MAX_PDF_BYTES ? null : buf.toString('base64');
  } catch { return null; }
}

const norm = (s: string) => s.toLowerCase().replace(/&amp;/g, '&').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const dateStr = (d: Date | string | null) => (d ? new Date(d).toISOString().slice(0, 10) : null);
const validDate = (s: string | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : null);
const validTs = (s: string | null) => (s && !Number.isNaN(Date.parse(s)) && /\d{4}-\d{2}-\d{2}T/.test(s) ? new Date(s) : null);
const host = (u: string | null) => { try { return u ? new URL(u).hostname.toLowerCase() : null; } catch { return null; } };

export async function trackOnce(opts: { slug?: string } = {}) {
  if (!claudeConfigured()) return { skipped: 'No Claude credentials: run `ant auth login` or set ANTHROPIC_API_KEY in .env.local' };
  const sql = db();

  // Finished events stop being tracked; mark them completed without asking Claude.
  await sql`UPDATE tournaments SET event_status = 'completed' WHERE event_status = 'scheduled' AND ends_on < current_date - 1`;

  const tours = await sql<Tour[]>`
    SELECT id, slug, name_original, level, verify_status, region, starts_on, ends_on, venue, city, country_code, state_code,
           event_status, categories, official_url, organiser_id, source_id, track_hash, tracked_at, timezone
      FROM tournaments
     WHERE verify_status IN ('verified','changed_needs_review','pending_review','detected')
       AND event_status IN ('scheduled','postponed')
       AND (ends_on IS NULL OR ends_on >= current_date - 1)
       ${opts.slug ? sql`AND slug = ${opts.slug}` : sql``}
     ORDER BY tracked_at NULLS FIRST
     LIMIT ${MAX_PER_RUN}`;

  const summary = { tournaments: tours.length, unchanged: 0, extracted: 0, applied: 0, suggested: 0, failed: 0 };
  for (const t of tours) {
    try {
      const r = await trackTournament(t);
      if (r === 'unchanged') summary.unchanged++;
      else { summary.extracted++; summary.applied += r.applied; summary.suggested += r.suggested; }
    } catch (e) {
      summary.failed++;
      await sql`UPDATE tournaments SET track_error = ${String((e as Error).message).slice(0, 500)}, tracked_at = now() WHERE id = ${t.id}`;
    }
  }
  return { ...summary, at: new Date().toISOString() };
}

async function trackTournament(t: Tour): Promise<'unchanged' | { applied: number; suggested: number }> {
  const sql = db();
  const windows = await sql<Win[]>`
    SELECT id, categories, label, opens_at, closes_at, entry_fee_amount, entry_fee_currency, age_min, age_max, age_cutoff_date,
           eligibility_original, registration_url, source_url, source_id, verify_status
      FROM registration_windows WHERE tournament_id = ${t.id} AND verify_status <> 'rejected'`;
  const knownDocs = await sql<{ url: string; file_type: string | null }[]>`
    SELECT url, file_type FROM tournament_documents WHERE tournament_id = ${t.id} AND status <> 'hidden' ORDER BY created_at DESC`;

  // 1. Read the official sources.
  const pageUrls = [...new Set([t.official_url, ...windows.flatMap((w) => [w.source_url, w.registration_url])].filter((u): u is string => !!u && /^https:\/\//.test(u)))];
  const sources: SourceInput[] = [];
  const pageText = new Map<string, string>();
  const found: ReturnType<typeof findDocumentLinks> = [];
  for (const url of pageUrls) {
    const res = await politeFetch(url, null, 2, 20_000);
    if (!res.ok) continue;
    let text = htmlToText(res.text);
    if (text.length > MAX_PAGE_CHARS) {
      console.warn(`track ${t.slug}: ${url} is ${text.length} characters; only the first ${MAX_PAGE_CHARS} are read`);
      text = text.slice(0, MAX_PAGE_CHARS);
    }
    pageText.set(url, text);
    sources.push({ kind: 'page', url, text });
    found.push(...findDocumentLinks(res.text, res.finalUrl));
    if (url === t.official_url) {
      const img = pageImage(res.text, res.finalUrl);
      if (img) await sql`UPDATE tournaments SET image_url = ${img} WHERE id = ${t.id} AND image_url IS DISTINCT FROM ${img}`;
    }
  }
  const pdfUrls = [...new Set([...knownDocs.filter((d) => d.file_type === 'pdf').map((d) => d.url), ...found.filter((d) => d.fileType === 'pdf').map((d) => d.url)])].slice(0, MAX_PDFS);
  const pdfHashes: string[] = [];
  for (const url of pdfUrls) {
    const b64 = await fetchPdf(url);
    if (!b64) continue;
    sources.push({ kind: 'pdf', url, base64: b64 });
    pdfHashes.push(createHash('sha256').update(b64).digest('hex'));
  }
  if (!sources.length) {
    await sql`UPDATE tournaments SET tracked_at = now(), track_error = 'Could not read any official page (blocked, offline or none set)' WHERE id = ${t.id}`;
    return 'unchanged';
  }

  // 2. Skip Claude when nothing changed (and it was read within the last week).
  const hash = createHash('sha256').update([...pageText.values(), ...pdfHashes].join('\u0000')).digest('hex');
  const fresh = t.tracked_at && Date.now() - t.tracked_at.getTime() < RECHECK_UNCHANGED_DAYS * 86400_000;
  if (hash === t.track_hash && fresh) {
    await sql`UPDATE tournaments SET tracked_at = now(), track_error = NULL WHERE id = ${t.id}`;
    return 'unchanged';
  }

  // 3. Extract.
  const context = `Tournament on record: "${t.name_original}" (${t.level}, ${t.region}). Time zone: ${t.timezone}. Today is ${new Date().toISOString().slice(0, 10)}.`;
  const x = await extractTournament(context, sources);
  if (!x) throw new Error('Claude declined to read these sources');
  if (!x.is_snooker_tournament) throw new Error('The official sources do not describe a snooker tournament; check the links');

  // 4. Apply.
  const counts = await applyExtraction(t, windows, x, pageText, found);
  await sql`UPDATE tournaments SET track_hash = ${hash}, tracked_at = now(), track_error = NULL, read_method = 'claude',
              auto_updated_at = CASE WHEN ${counts.applied > 0} THEN now() ELSE auto_updated_at END WHERE id = ${t.id}`;
  return counts;
}

export async function applyExtraction(t: Tour, windows: Win[], x: ExtractionT, pageText: Map<string, string>, found: ReturnType<typeof findDocumentLinks>) {
  const sql = db();
  const live = t.verify_status === 'verified' || t.verify_status === 'changed_needs_review';
  let applied = 0, suggested = 0;
  const officialHosts = new Set((await sql<{ host: string }[]>`SELECT host FROM official_hosts WHERE organisation_id = ${t.organiser_id}`).map((r) => r.host));
  for (const u of [t.official_url, ...windows.map((w) => w.source_url)]) { const h = host(u); if (h) officialHosts.add(h); }

  /** Finds the supporting quote and checks it word for word against the page it names (PDFs can't be checked here). */
  const evidence = (list: ExtractionT['tournament']['evidence'], field: string) => {
    const e = list.find((v) => v.field === field);
    if (!e) return null;
    const text = pageText.get(e.source_url);
    const verified = text ? norm(text).includes(norm(e.quote)) : false;
    const fromPdf = !text && /\.pdf(\?|#|$)/i.test(e.source_url);
    if (!verified && !fromPdf) return null; // a quote we can't find on the page is not used
    return { url: e.source_url, quote: e.quote.slice(0, 400), verified };
  };
  let ex: typeof sql = sql; // set to the transaction below
  const log = (field: string, oldV: unknown, newV: unknown, ev: { url: string; quote: string; verified: boolean } | null, status: 'applied' | 'suggested', windowId: string | null = null) =>
    ex`INSERT INTO tournament_updates (tournament_id, window_id, field, old_value, new_value, evidence_url, evidence_quote, quote_verified, status)
        VALUES (${t.id}, ${windowId}, ${field}, ${oldV == null ? null : String(oldV)}, ${newV == null ? null : String(newV)},
                ${ev?.url ?? null}, ${ev?.quote ?? null}, ${ev?.verified ?? false}, ${status})`;

  await sql.begin(async (tx) => {
    ex = tx as unknown as typeof sql;
    await tx`SELECT set_config('app.reason', 'automatic update from official sources', true)`;

    // --- Tournament fields ---
    const T = x.tournament;
    const changes: Record<string, unknown> = {};
    const consider = async (field: keyof Tour & string, column: string, current: unknown, next: unknown, onlyIfEmptyWhenLive = false) => {
      if (next == null || (Array.isArray(next) && !next.length)) return;
      const same = Array.isArray(next) ? [...(current as string[])].sort().join() === [...next].sort().join() : String(current ?? '') === String(next);
      if (same) return;
      if (live && onlyIfEmptyWhenLive && current != null && current !== 'other') return;
      const ev = evidence(T.evidence, field);
      if (!ev) return;
      changes[column] = next;
      await log(field, Array.isArray(current) ? (current as string[]).join(', ') : current instanceof Date ? dateStr(current) : current,
                Array.isArray(next) ? next.join(', ') : next, ev, 'applied');
      applied++;
    };
    await consider('name_original', 'name_original', t.name_original, T.name, true);
    await consider('level', 'level', t.level, T.level, true);
    await consider('starts_on', 'starts_on', dateStr(t.starts_on), validDate(T.starts_on));
    await consider('ends_on', 'ends_on', dateStr(t.ends_on), validDate(T.ends_on));
    await consider('venue', 'venue', t.venue, T.venue?.slice(0, 200) ?? null);
    await consider('city', 'city', t.city, T.city?.slice(0, 120) ?? null);
    await consider('country_code', 'country_code', t.country_code, T.country_code && /^[A-Z]{2}$/.test(T.country_code) ? T.country_code : null);
    await consider('state_code', 'state_code', t.state_code, T.indian_state_code && /^[A-Z]{2}$/.test(T.indian_state_code) ? T.indian_state_code : null);
    await consider('event_status', 'event_status', t.event_status, T.event_status === 'scheduled' ? null : T.event_status);
    await consider('categories', 'categories', t.categories, T.categories);
    if (Object.keys(changes).length) {
      const s = changes as Record<string, string | string[]>;
      await tx`UPDATE tournaments SET
          name_original = COALESCE(${s.name_original ?? null}, name_original),
          level = COALESCE(${s.level ?? null}::event_level_t, level),
          starts_on = COALESCE(${s.starts_on ?? null}::date, starts_on),
          ends_on = COALESCE(${s.ends_on ?? null}::date, ends_on),
          venue = COALESCE(${s.venue ?? null}, venue), city = COALESCE(${s.city ?? null}, city),
          country_code = COALESCE(${s.country_code ?? null}, country_code), state_code = COALESCE(${s.state_code ?? null}, state_code),
          event_status = COALESCE(${s.event_status ?? null}, event_status),
          categories = COALESCE(${(s.categories as string[] | undefined) ?? null}::category_t[], categories),
          updated_at = now()
        WHERE id = ${t.id}`;
    }

    // --- Entry windows ---
    const key = (c: string[]) => [...c].sort().join(',');
    const used = new Set<string>();
    for (const xw of x.entry_windows) {
      const match = windows.find((w) => !used.has(w.id) && key(w.categories) === key(xw.categories))
        ?? (windows.length === 1 && x.entry_windows.length === 1 ? windows[0] : undefined);
      const fields = {
        opens_at: validTs(xw.opens_at), closes_at: validTs(xw.closes_at),
        entry_fee_amount: xw.entry_fee_amount != null && xw.entry_fee_amount >= 0 ? xw.entry_fee_amount : null,
        entry_fee_currency: xw.entry_fee_currency && /^[A-Z]{3}$/.test(xw.entry_fee_currency) ? xw.entry_fee_currency : null,
        age_min: xw.age_min != null && xw.age_min > 0 && xw.age_min < 100 ? Math.round(xw.age_min) : null,
        age_max: xw.age_max != null && xw.age_max > 0 && xw.age_max < 100 ? Math.round(xw.age_max) : null,
        age_cutoff_date: validDate(xw.age_cutoff_date),
        eligibility_original: xw.eligibility_summary?.slice(0, 300) ?? null,
        registration_url: xw.registration_url && /^https:\/\//.test(xw.registration_url) && officialHosts.has(host(xw.registration_url) ?? '') ? xw.registration_url : null,
      };
      if (fields.entry_fee_amount != null && !fields.entry_fee_currency) fields.entry_fee_amount = null;

      if (match) {
        used.add(match.id);
        const set: Record<string, unknown> = {};
        const cur: Record<string, unknown> = {
          opens_at: match.opens_at?.getTime() ?? null, closes_at: match.closes_at?.getTime() ?? null,
          entry_fee_amount: match.entry_fee_amount == null ? null : Number(match.entry_fee_amount), entry_fee_currency: match.entry_fee_currency,
          age_min: match.age_min, age_max: match.age_max, age_cutoff_date: dateStr(match.age_cutoff_date),
          eligibility_original: match.eligibility_original, registration_url: match.registration_url,
        };
        for (const [f, v] of Object.entries(fields)) {
          if (v == null) continue;
          const cmp = v instanceof Date ? v.getTime() : v;
          if (cmp === cur[f]) continue;
          // Eligibility is a summary in our own words: change it only when the old one is empty.
          if (f === 'eligibility_original' && cur[f]) continue;
          const evField = f === 'entry_fee_currency' ? 'entry_fee_amount' : f === 'eligibility_original' ? 'eligibility_summary' : f;
          const ev = evidence(xw.evidence, evField) ?? (f === 'eligibility_original' ? evidence(xw.evidence, 'eligibility') : null);
          if (!ev) continue;
          set[f] = v;
          const oldV = f.endsWith('_at') && cur[f] != null ? new Date(cur[f] as number).toISOString() : cur[f];
          await log(f, oldV, v instanceof Date ? v.toISOString() : v, ev, 'applied', match.id);
          applied++;
        }
        if (Object.keys(set).length) {
          const s = set as Record<string, string | number | Date | null>;
          await tx`UPDATE registration_windows SET
              opens_at = COALESCE(${s.opens_at ?? null}::timestamptz, opens_at), closes_at = COALESCE(${s.closes_at ?? null}::timestamptz, closes_at),
              entry_fee_amount = COALESCE(${s.entry_fee_amount ?? null}::numeric, entry_fee_amount),
              entry_fee_currency = COALESCE(${s.entry_fee_currency ?? null}, entry_fee_currency),
              age_min = COALESCE(${s.age_min ?? null}::smallint, age_min), age_max = COALESCE(${s.age_max ?? null}::smallint, age_max),
              age_cutoff_date = COALESCE(${s.age_cutoff_date ?? null}::date, age_cutoff_date),
              eligibility_original = COALESCE(${s.eligibility_original ?? null}, eligibility_original),
              eligibility_lang = CASE WHEN ${s.eligibility_original ?? null}::text IS NOT NULL THEN 'en' ELSE eligibility_lang END,
              registration_url = COALESCE(${s.registration_url ?? null}, registration_url),
              auto_updated_at = now()
            WHERE id = ${match.id}`;
        }
      } else if (fields.closes_at || fields.registration_url || fields.entry_fee_amount != null) {
        // A new entry (e.g. a juniors' deadline announced later): staff check it before it goes live.
        const ev = evidence(xw.evidence, 'closes_at') ?? evidence(xw.evidence, 'registration_url') ?? evidence(xw.evidence, 'entry_fee_amount');
        if (!ev) continue;
        const sourceId = windows[0]?.source_id ?? t.source_id;
        if (!sourceId) continue;
        const [w] = await tx<{ id: string }[]>`
          INSERT INTO registration_windows (tournament_id, label, categories, opens_at, closes_at, entry_fee_amount, entry_fee_currency,
                 age_min, age_max, age_cutoff_date, eligibility_original, eligibility_lang, registration_url, source_id, source_url,
                 verify_status, verified_method, verified_at, review_note, auto_updated_at)
          VALUES (${t.id}, ${xw.label?.slice(0, 120) ?? null}, ${xw.categories.length ? xw.categories : ['open']}::category_t[],
                  ${fields.opens_at}, ${fields.closes_at}, ${fields.entry_fee_amount}, ${fields.entry_fee_currency},
                  ${fields.age_min}, ${fields.age_max}, ${fields.age_cutoff_date}, ${fields.eligibility_original}, 'en',
                  ${fields.registration_url}, ${sourceId}, ${ev.url}, 'verified', 'source', now(),
                  ${'Found automatically on ' + ev.url + '. Quote: "' + ev.quote.slice(0, 200) + '"'}, now())
          RETURNING id`;
        await log('new_entry_window', null, xw.label ?? xw.categories.join(', '), ev, 'applied', w.id);
        suggested++;
      }
    }

    // --- Documents ---
    // Only links actually present on an official page; Claude's reading improves their names and types.
    const docs = new Map<string, { title: string; kind: string; fileType: string }>();
    for (const d of found) docs.set(d.url, { title: d.title, kind: d.kind, fileType: d.fileType });
    for (const d of x.documents) {
      const prev = docs.get(d.url);
      if (prev) docs.set(d.url, { ...prev, title: d.title.slice(0, 200) || prev.title, kind: d.kind });
    }
    for (const [url, d] of docs) {
      const status = live ? 'approved' : 'suggested';
      const rows = await tx`
        INSERT INTO tournament_documents (tournament_id, kind, title, url, file_type, status, found_on)
        VALUES (${t.id}, ${d.kind}::doc_kind_t, ${d.title.length >= 2 ? d.title : 'Document'}, ${url}, ${d.fileType}, ${status}, ${'tracker'})
        ON CONFLICT (tournament_id, url) DO NOTHING RETURNING id`;
      if (rows.length) {
        await log('document', null, d.title, { url, quote: d.title, verified: true }, status === 'approved' ? 'applied' : 'suggested');
        if (status === 'approved') applied++; else suggested++;
      }
    }
  });
  return { applied, suggested };
}
