'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db, withActor } from '@/lib/db';
import { requireStaff, signIn, signOut } from '@/lib/auth';
import { rateLimit } from '@/lib/ratelimit';
import { translateField } from '@/lib/translate';
import { isLang, type Lang } from '@/lib/i18n';
import { CURATED_PLATFORMS } from '@/lib/media/accounts';
import { parsePostUrl } from '@/lib/media/curated';
import { DOC_KINDS, fileType, guessKind, scanForDocuments } from '@/lib/documents';
import { trackOnce } from '../../../workers/track';

const uuid = z.string().uuid();
const optUrl = z.string().trim().max(2000).refine((s) => s === '' || /^https:\/\/[^\s]+$/.test(s), 'Must be an https:// link');
const optDate = z.string().trim().refine((s) => s === '' || /^\d{4}-\d{2}-\d{2}$/.test(s), 'Date must be YYYY-MM-DD');
const optDateTime = z.string().trim().refine((s) => s === '' || !Number.isNaN(Date.parse(s)), 'Invalid date/time');
const nul = (s: string | undefined | null) => (s === undefined || s === null || s.trim() === '' ? null : s.trim());

function fail(path: string, msg: string): never {
  redirect(`${path}${path.includes('?') ? '&' : '?'}error=${encodeURIComponent(msg)}`);
}

/* ---------------- auth ---------------- */

export async function signInAction(fd: FormData) {
  if (!(await rateLimit('login', 8, 900))) redirect('/admin/login?error=rate');
  const email = String(fd.get('email') ?? '').trim().toLowerCase().slice(0, 200);
  const password = String(fd.get('password') ?? '').slice(0, 200);
  const staff = await signIn(email, password);
  if (!staff) redirect('/admin/login?error=1');
  redirect('/admin');
}

export async function signOutAction() {
  await signOut();
  redirect('/admin/login');
}

/* ---------------- registration windows ---------------- */

const WindowForm = z.object({
  id: uuid,
  label: z.string().max(200),
  opens_at: optDateTime, closes_at: optDateTime,
  entry_fee_amount: z.string().trim().refine((s) => s === '' || /^\d+(\.\d{1,2})?$/.test(s), 'Fee must be a number'),
  entry_fee_currency: z.string().trim().refine((s) => s === '' || /^[A-Z]{3}$/.test(s), 'Currency must be a 3-letter code'),
  eligibility: z.string().max(600),
  eligibility_lang: z.string().refine((s) => s === '' || isLang(s) || s === 'other'),
  age_min: z.string().refine((s) => s === '' || /^\d{1,2}$/.test(s)),
  age_max: z.string().refine((s) => s === '' || /^\d{1,2}$/.test(s)),
  age_cutoff_date: optDate,
  registration_url: optUrl,
  review_note: z.string().max(2000),
});

export async function saveWindow(fd: FormData) {
  const staff = await requireStaff(['admin', 'editor']);
  const path = `/admin/review/w/${fd.get('id')}`;
  const p = WindowForm.safeParse(Object.fromEntries(fd));
  if (!p.success) fail(path, p.error.issues[0].message);
  const f = p.data;
  await withActor(staff.id, 'edit entry window', async (tx) => {
    await tx`UPDATE registration_windows SET
        label = ${nul(f.label)}, opens_at = ${nul(f.opens_at)}, closes_at = ${nul(f.closes_at)},
        entry_fee_amount = ${nul(f.entry_fee_amount)}, entry_fee_currency = ${nul(f.entry_fee_currency)},
        eligibility_original = ${nul(f.eligibility)}, eligibility_lang = ${nul(f.eligibility_lang)}::lang_t,
        age_min = ${nul(f.age_min)}, age_max = ${nul(f.age_max)}, age_cutoff_date = ${nul(f.age_cutoff_date)},
        registration_url = ${nul(f.registration_url)}, review_note = ${nul(f.review_note)},
        verify_status = CASE WHEN verify_status = 'detected' THEN 'pending_review' ELSE verify_status END
      WHERE id = ${f.id}`;
  }).catch((e) => fail(path, String(e.message ?? e)));
  revalidatePath('/', 'layout');
  redirect(`${path}?saved=1`);
}

const CHECKS = ['check_dates', 'check_fee', 'check_link', 'check_eligibility', 'check_tournament'] as const;

export async function verifyWindow(fd: FormData) {
  const staff = await requireStaff(['admin']);
  const id = uuid.parse(fd.get('id'));
  const path = `/admin/review/w/${id}`;
  for (const c of CHECKS) if (fd.get(c) !== 'on') fail(path, 'Tick every confirmation box after checking the organiser’s page.');
  const sql = db();
  const [w] = await sql<{ registration_url: string | null; host: string | null; organiser_id: string | null; official_url: string | null;
    src_checked: Date | null; src_official: boolean; tournament_id: string; currency: string | null; closes_at: Date | null }[]>`
    SELECT w.registration_url, w.registration_url_host AS host, t.organiser_id, t.official_url, s.url_verified_at AS src_checked,
           s.is_official AS src_official, w.tournament_id, w.entry_fee_currency AS currency, w.closes_at
      FROM registration_windows w JOIN tournaments t ON t.id = w.tournament_id JOIN sources s ON s.id = w.source_id WHERE w.id = ${id}`;
  if (!w) fail(path, 'Not found');
  if (!w.src_official || !w.src_checked) fail(path, 'The source of this entry is not an official source that a person has checked. Check it on the Sources page first.');
  if (!w.registration_url) fail(path, 'Add the organiser’s registration link first.');
  if (!w.official_url) fail(path, 'Add the tournament’s official page first.');
  if (!w.closes_at) fail(path, 'Add the entry deadline first (entries without a deadline can’t be verified).');
  const hostOk = await sql`SELECT 1 FROM official_hosts WHERE organisation_id = ${w.organiser_id} AND host = ${w.host}`;
  if (!hostOk.length) fail(path, `The registration link's host (${w.host}) is not an approved host for this organiser. Add it on the Sources page if it really is theirs.`);

  await withActor(staff.id, 'verified against organiser page', async (tx) => {
    const fx = w.currency && w.currency !== 'INR'
      ? (await tx<{ id: number }[]>`SELECT id FROM fx_rates WHERE base = ${w.currency} AND quote = 'INR' ORDER BY as_of DESC LIMIT 1`)[0]?.id ?? null
      : null;
    await tx`UPDATE tournaments SET verify_status = 'verified', verified_by = ${staff.id}, verified_at = now()
              WHERE id = ${w.tournament_id} AND verify_status <> 'verified'`;
    await tx`UPDATE registration_windows SET verify_status = 'verified', verified_method = 'admin', verified_by = ${staff.id},
              verified_at = now(), last_checked_at = now(), fee_fx_rate_id = ${fx}
              WHERE id = ${id}`;
    await tx`UPDATE field_evidence SET confirmed_by = ${staff.id}, confirmed_at = now()
              WHERE superseded_at IS NULL AND confirmed_at IS NULL
                AND ((entity_type = 'registration_window' AND entity_id = ${id})
                  OR (entity_type = 'tournament' AND entity_id = ${w.tournament_id}))`;
  }).catch((e) => fail(path, String(e.message ?? e)));
  revalidatePath('/', 'layout');
  redirect(`${path}?verified=1`);
}

export async function rejectWindow(fd: FormData) {
  const staff = await requireStaff(['admin', 'editor']);
  const id = uuid.parse(fd.get('id'));
  const reason = String(fd.get('reason') ?? '').trim().slice(0, 500) || 'rejected';
  await withActor(staff.id, reason, (tx) => tx`
    UPDATE registration_windows SET verify_status = 'rejected', verified_method = NULL, verified_by = NULL, verified_at = NULL,
           review_note = concat_ws(E'\n', review_note, ${'Rejected: ' + reason}) WHERE id = ${id}`);
  revalidatePath('/', 'layout');
  redirect('/admin/review?rejected=1');
}

export async function addEvidence(fd: FormData) {
  const staff = await requireStaff(['admin', 'editor']);
  const id = uuid.parse(fd.get('id'));
  const type = fd.get('entity_type') === 'tournament' ? 'tournament' : 'registration_window';
  const path = type === 'tournament' ? `/admin/review/t/${id}` : `/admin/review/w/${id}`;
  const p = z.object({ field_name: z.string().min(2).max(60), value_text: z.string().min(1).max(300),
    evidence_url: z.string().url().max(2000), evidence_excerpt: z.string().max(300) }).safeParse(Object.fromEntries(fd));
  if (!p.success) fail(path, p.error.issues[0].message);
  await db()`INSERT INTO field_evidence (entity_type, entity_id, field_name, value_text, evidence_url, evidence_excerpt, confirmed_by, confirmed_at)
    VALUES (${type}, ${id}, ${p.data.field_name}, ${p.data.value_text}, ${p.data.evidence_url}, ${nul(p.data.evidence_excerpt)}, ${staff.id}, now())`;
  redirect(`${path}?saved=1`);
}

/* ---------------- tournaments ---------------- */

const TournamentForm = z.object({
  id: uuid,
  name_original: z.string().trim().min(3).max(300),
  name_lang: z.string().refine((s) => isLang(s) || s === 'other'),
  level: z.enum(['district', 'state', 'national', 'asian', 'world', 'professional_tour', 'q_school', 'amateur_open', 'other']),
  region: z.enum(['india', 'global']),
  country_code: z.string().trim().refine((s) => s === '' || /^[A-Z]{2}$/.test(s)),
  state_code: z.string().trim().refine((s) => s === '' || /^IN-[A-Z]{2}$/.test(s)),
  city: z.string().max(120), venue: z.string().max(200),
  starts_on: optDate, ends_on: optDate,
  official_url: optUrl,
  review_note: z.string().max(2000),
});

export async function saveTournament(fd: FormData) {
  const staff = await requireStaff(['admin', 'editor']);
  const id = String(fd.get('id'));
  const back = String(fd.get('back') ?? `/admin/review/t/${id}`);
  const p = TournamentForm.safeParse(Object.fromEntries(fd));
  if (!p.success) fail(back, p.error.issues[0].message);
  const f = p.data;
  const cats = fd.getAll('categories').map(String).filter((c) => ['open', 'junior', 'women', 'seniors', 'para', 'masters'].includes(c));
  await withActor(staff.id, 'edit tournament', (tx) => tx`
    UPDATE tournaments SET name_original = ${f.name_original}, name_lang = ${f.name_lang}::lang_t, level = ${f.level}::event_level_t,
      region = ${f.region}::region_t, country_code = ${nul(f.country_code)}, state_code = ${nul(f.state_code)},
      city = ${nul(f.city)}, venue = ${nul(f.venue)}, starts_on = ${nul(f.starts_on)}, ends_on = ${nul(f.ends_on)},
      official_url = ${nul(f.official_url)}, review_note = ${nul(f.review_note)},
      categories = ${cats.length ? cats : ['open']}::category_t[], updated_at = now()
    WHERE id = ${f.id}`).catch((e) => fail(back, String(e.message ?? e)));
  revalidatePath('/', 'layout');
  redirect(`${back}${back.includes('?') ? '&' : '?'}saved=1`);
}

export async function addWindowToTournament(fd: FormData) {
  const staff = await requireStaff(['admin', 'editor']);
  const tid = uuid.parse(fd.get('id'));
  const source_url = String(fd.get('source_url') ?? '').trim();
  const sourceSlug = String(fd.get('source_slug') ?? '');
  if (!/^https:\/\//.test(source_url)) fail(`/admin/review/t/${tid}`, 'Give the https:// link of the organiser page where the entry is announced.');
  const [src] = await db()<{ id: string }[]>`SELECT id FROM sources WHERE slug = ${sourceSlug} AND is_official`;
  if (!src) fail(`/admin/review/t/${tid}`, 'Choose the official source the entry was announced on.');
  const [w] = await withActor(staff.id, 'new entry window', (tx) => tx<{ id: string }[]>`
    INSERT INTO registration_windows (tournament_id, source_id, source_url, verify_status)
    VALUES (${tid}, ${src.id}, ${source_url}, 'pending_review') RETURNING id`);
  redirect(`/admin/review/w/${w.id}`);
}

export async function verifyTournamentOnly(fd: FormData) {
  const staff = await requireStaff(['admin']);
  const id = uuid.parse(fd.get('id'));
  const path = `/admin/review/t/${id}`;
  if (fd.get('check_tournament') !== 'on') fail(path, 'Confirm you checked the official page.');
  await withActor(staff.id, 'tournament verified against official page', async (tx) => {
    await tx`UPDATE tournaments SET verify_status = 'verified', verified_by = ${staff.id}, verified_at = now() WHERE id = ${id}`;
    await tx`UPDATE field_evidence SET confirmed_by = ${staff.id}, confirmed_at = now()
              WHERE entity_type = 'tournament' AND entity_id = ${id} AND superseded_at IS NULL AND confirmed_at IS NULL`;
  })
    .catch((e) => fail(path, String(e.message ?? e)));
  revalidatePath('/', 'layout');
  redirect(`${path}?verified=1`);
}

/* ---------------- translations ---------------- */

export async function machineTranslate(fd: FormData) {
  await requireStaff(['admin', 'editor', 'translator']);
  const id = uuid.parse(fd.get('id'));
  const path = `/admin/review/w/${id}`;
  const [w] = await db()<{ tid: string; name: string; name_lang: string; elig: string | null; elig_lang: string | null }[]>`
    SELECT t.id AS tid, t.name_original AS name, t.name_lang, w.eligibility_original AS elig, w.eligibility_lang AS elig_lang
      FROM registration_windows w JOIN tournaments t ON t.id = w.tournament_id WHERE w.id = ${id}`;
  try {
    const r1 = isLang(w.name_lang) ? await translateField({ entityType: 'tournament', entityId: w.tid, field: 'name', text: w.name, sourceLang: w.name_lang as Lang }) : { done: 0 };
    const r2 = w.elig && isLang(w.elig_lang) ? await translateField({ entityType: 'registration_window', entityId: id, field: 'eligibility', text: w.elig, sourceLang: w.elig_lang as Lang }) : { done: 0 };
    if ('skipped' in r1 && r1.skipped) fail(path, r1.skipped);
    revalidatePath('/', 'layout');
    redirect(`${path}?translated=${(r1.done ?? 0) + (r2.done ?? 0)}`);
  } catch (e) {
    if ((e as { digest?: string })?.digest?.startsWith('NEXT_REDIRECT')) throw e;
    fail(path, `Translation failed: ${(e as Error).message}`);
  }
}

export async function saveTranslation(fd: FormData) {
  const staff = await requireStaff(['admin', 'editor', 'translator']);
  const back = String(fd.get('back'));
  const p = z.object({ entity_type: z.enum(['tournament', 'registration_window']), entity_id: uuid, field_name: z.enum(['name', 'eligibility']),
    target_lang: z.string().refine(isLang), source_lang: z.string().refine(isLang), text: z.string().trim().min(1).max(600),
    source_text: z.string().min(1) }).safeParse(Object.fromEntries(fd));
  if (!p.success) fail(back, p.error.issues[0].message);
  const f = p.data;
  const { sourceHash } = await import('@/lib/translate');
  await db()`INSERT INTO translations (entity_type, entity_id, field_name, source_lang, target_lang, source_hash, text, provider, confidence, review_status, reviewed_by, reviewed_at)
    VALUES (${f.entity_type}, ${f.entity_id}, ${f.field_name}, ${f.source_lang}::lang_t, ${f.target_lang}::lang_t, ${sourceHash(f.source_text)},
            ${f.text}, 'human', 1, 'approved', ${staff.id}, now())
    ON CONFLICT (entity_type, entity_id, field_name, target_lang, source_hash)
    DO UPDATE SET text = EXCLUDED.text, provider = 'human', confidence = 1, review_status = 'corrected', reviewed_by = ${staff.id}, reviewed_at = now()`;
  revalidatePath('/', 'layout');
  redirect(`${back}${back.includes('?') ? '&' : '?'}saved=1`);
}

/* ---------------- sources ---------------- */

export async function markSourceChecked(fd: FormData) {
  const staff = await requireStaff(['admin']);
  const id = uuid.parse(fd.get('id'));
  if (fd.get('confirm') !== 'on') fail('/admin/sources', 'Tick the box to confirm you opened the site yourself.');
  const clearHold = fd.get('clear_hold') === 'on';
  const [s] = await db()<{ hold: boolean }[]>`SELECT hold FROM sources WHERE id = ${id}`;
  if (s?.hold && !clearHold) fail('/admin/sources', 'This source is on hold. Read the research note, then tick "Clear the hold" as well.');
  await withActor(staff.id, 'source URL checked by hand', (tx) => tx`
    UPDATE sources SET url_verified_by = ${staff.id}, url_verified_at = now(), hold = false, active = true, updated_at = now() WHERE id = ${id}`);
  redirect('/admin/sources?saved=1');
}

export async function setSourceActive(fd: FormData) {
  const staff = await requireStaff(['admin']);
  const id = uuid.parse(fd.get('id'));
  const active = fd.get('active') === 'true';
  await withActor(staff.id, active ? 'source enabled' : 'source disabled', (tx) => tx`
    UPDATE sources SET active = ${active}, updated_at = now() WHERE id = ${id}`).catch((e) => fail('/admin/sources', String(e.message ?? e)));
  redirect('/admin/sources?saved=1');
}

export async function addOfficialHost(fd: FormData) {
  const staff = await requireStaff(['admin']);
  const org = uuid.parse(fd.get('organisation_id'));
  const host = String(fd.get('host') ?? '').trim().toLowerCase();
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) fail('/admin/sources', 'Enter a host name like entries.example.org');
  await withActor(staff.id, 'approved registration host', (tx) => tx`
    INSERT INTO official_hosts (organisation_id, host, added_by) VALUES (${org}, ${host}, ${staff.id}) ON CONFLICT DO NOTHING`);
  revalidatePath('/', 'layout');
  redirect('/admin/sources?saved=1');
}

export async function removeOfficialHost(fd: FormData) {
  const staff = await requireStaff(['admin']);
  const org = uuid.parse(fd.get('organisation_id'));
  const host = String(fd.get('host') ?? '');
  await withActor(staff.id, 'removed registration host', (tx) => tx`DELETE FROM official_hosts WHERE organisation_id = ${org} AND host = ${host}`);
  revalidatePath('/', 'layout');
  redirect('/admin/sources?saved=1');
}

/* ---------------- settings ---------------- */

export async function saveClosingSoon(fd: FormData) {
  const staff = await requireStaff(['admin']);
  const days = Number(fd.get('days'));
  if (!Number.isInteger(days) || days < 1 || days > 90) fail('/admin/settings', 'Days must be between 1 and 90.');
  await db()`INSERT INTO site_settings (key, value, updated_by) VALUES ('closing_soon_window', ${`${days} days`}, ${staff.id})
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()`;
  revalidatePath('/', 'layout');
  redirect('/admin/settings?saved=1');
}

export async function addFxRate(fd: FormData) {
  const staff = await requireStaff(['admin']);
  const p = z.object({ base: z.string().regex(/^[A-Z]{3}$/), rate: z.string().regex(/^\d+(\.\d{1,8})?$/),
    provider: z.string().trim().min(2).max(200), as_of: z.string().refine((s) => !Number.isNaN(Date.parse(s))) }).safeParse(Object.fromEntries(fd));
  if (!p.success) fail('/admin/settings', 'Check the currency code, rate, source and date.');
  const f = p.data;
  await withActor(staff.id, `FX rate ${f.base}/INR from ${f.provider}`, async (tx) => {
    const [r] = await tx<{ id: number }[]>`INSERT INTO fx_rates (base, quote, rate, provider, as_of) VALUES (${f.base}, 'INR', ${f.rate}, ${f.provider}, ${f.as_of})
      ON CONFLICT (base, quote, as_of) DO UPDATE SET rate = EXCLUDED.rate, provider = EXCLUDED.provider RETURNING id`;
    // Point live entries in this currency at the newest rate.
    await tx`UPDATE registration_windows SET fee_fx_rate_id = ${r.id} WHERE entry_fee_currency = ${f.base}`;
  });
  revalidatePath('/', 'layout');
  redirect('/admin/settings?saved=1');
}

/* ---------------- social posts (official embeds) ---------------- */

export async function addSocialPost(fd: FormData) {
  const staff = await requireStaff(['admin', 'editor']);
  const post = parsePostUrl(String(fd.get('url') ?? ''));
  if (!post) fail('/admin/social', 'That link isn’t a single Instagram, X, Facebook, TikTok or YouTube post. Open the post and copy its address.');
  const group = z.enum(['players', 'official', 'media']).parse(fd.get('group'));
  const region = z.enum(['india', 'global']).parse(fd.get('region'));
  const caption = String(fd.get('caption') ?? '').trim().slice(0, 120);
  if (!caption) fail('/admin/social', 'Enter the account name to show on the card.');
  const posted = String(fd.get('posted') ?? '').trim();
  if (posted && !/^\d{4}-\d{2}-\d{2}$/.test(posted)) fail('/admin/social', 'Date must be YYYY-MM-DD');
  const p = CURATED_PLATFORMS[post.platform];
  await withActor(staff.id, 'added social post', async (tx) => {
    await tx`INSERT INTO sources (slug, name, kind, platform, homepage_url, region, active)
             VALUES (${'curated-' + post.platform}, ${p.name + ' (posts added by staff)'}, 'social_account', ${post.platform}::platform_t,
                     ${p.homepage}, 'global', true) ON CONFLICT (slug) DO NOTHING`;
    await tx`INSERT INTO items (source_id, type, platform, external_id, url, canonical_url, title_original, language, published_at, region, embed, status)
             SELECT id, 'social_post', ${post.platform}::platform_t, ${post.externalId}, ${post.url}, ${post.url}, ${caption}, 'en',
                    ${posted ? `${posted}T12:00:00+05:30` : new Date().toISOString()}::timestamptz, ${region}::region_t,
                    ${tx.json({ curated: true, group, handle: post.handle })}, 'visible'
               FROM sources WHERE slug = ${'curated-' + post.platform}
             ON CONFLICT DO NOTHING`;
  }).catch((e) => fail('/admin/social', String(e.message ?? e)));
  revalidatePath('/', 'layout');
  redirect('/admin/social?saved=1');
}

export async function hideSocialPost(fd: FormData) {
  const staff = await requireStaff(['admin', 'editor']);
  const id = uuid.parse(fd.get('id'));
  await withActor(staff.id, 'hid social post', (tx) => tx`UPDATE items SET status = 'hidden_admin' WHERE id = ${id} AND type = 'social_post'`);
  revalidatePath('/', 'layout');
  redirect('/admin/social?saved=1');
}

/* ---------------- tournament documents ---------------- */

const DocForm = z.object({
  tournament_id: uuid,
  title: z.string().trim().min(2, 'Give the document a name (2–200 characters).').max(200),
  url: z.string().trim().regex(/^https:\/\/[^\s]+$/, 'The link must start with https://'),
  kind: z.enum(DOC_KINDS).optional(),
});

/** Staff add a document by link; it is approved straight away (they checked it). */
export async function addDocument(fd: FormData) {
  const staff = await requireStaff(['admin', 'editor']);
  const tid = String(fd.get('tournament_id'));
  const back = `/admin/review/t/${tid}#documents`;
  const p = DocForm.safeParse({ tournament_id: tid, title: fd.get('title'), url: fd.get('url'), kind: fd.get('kind') || undefined });
  if (!p.success) fail(back, p.error.issues[0].message);
  const d = p.data;
  await withActor(staff.id, 'added tournament document', (tx) => tx`
    INSERT INTO tournament_documents (tournament_id, kind, title, url, file_type, status, added_by, approved_by)
    VALUES (${d.tournament_id}, ${d.kind ?? guessKind(d.title)}::doc_kind_t, ${d.title}, ${d.url}, ${fileType(d.url)}, 'approved', ${staff.id}, ${staff.id})
    ON CONFLICT (tournament_id, url) DO UPDATE SET title = EXCLUDED.title, kind = EXCLUDED.kind, status = 'approved', approved_by = EXCLUDED.approved_by`)
    .catch((e) => fail(back, String(e.message ?? e)));
  revalidatePath('/', 'layout');
  redirect(`/admin/review/t/${tid}?saved=1#documents`);
}

/** Reads the tournament's official page and entry notices, and lists document links found there for approval. */
export async function scanDocuments(fd: FormData) {
  await requireStaff(['admin', 'editor']);
  const tid = uuid.parse(fd.get('tournament_id'));
  const back = `/admin/review/t/${tid}`;
  const [t] = await db()<{ official_url: string | null }[]>`SELECT official_url FROM tournaments WHERE id = ${tid}`;
  const windows = await db()<{ source_url: string; registration_url: string | null }[]>`SELECT source_url, registration_url FROM registration_windows WHERE tournament_id = ${tid}`;
  const pages = [t?.official_url, ...windows.flatMap((w) => [w.source_url, w.registration_url])].filter((u): u is string => !!u);
  if (!pages.length) fail(back, 'Add the official page link first, then scan it for documents.');
  const r = await scanForDocuments(tid, pages);
  const note = `Checked ${r.checked} official page(s), found ${r.found} new document link(s)` + (r.failed.length ? `; couldn’t read ${r.failed.join(', ')} (blocked or offline)` : '') + '.';
  redirect(`${back}?${r.found || !r.failed.length ? 'saved=1&' : ''}note=${encodeURIComponent(note)}#documents`);
}

export async function reviewDocument(fd: FormData) {
  const staff = await requireStaff(['admin', 'editor']);
  const id = uuid.parse(fd.get('id'));
  const tid = uuid.parse(fd.get('tournament_id'));
  const back = `/admin/review/t/${tid}`;
  const status = z.enum(['approved', 'hidden']).parse(fd.get('status'));
  const kind = z.enum(DOC_KINDS).parse(fd.get('kind') ?? 'other');
  const title = String(fd.get('title') ?? '').trim().slice(0, 200);
  if (title.length < 2) fail(back, 'Give the document a name.');
  await withActor(staff.id, status === 'approved' ? 'approved tournament document' : 'hid tournament document', (tx) => tx`
    UPDATE tournament_documents SET status = ${status}, kind = ${kind}::doc_kind_t, title = ${title},
           approved_by = ${status === 'approved' ? staff.id : null}
     WHERE id = ${id} AND tournament_id = ${tid}`);
  revalidatePath('/', 'layout');
  redirect(`${back}?saved=1#documents`);
}

/* ---------------- automatic tracking ---------------- */

/** Reads this tournament's official sources now instead of waiting for the next scheduled run. */
export async function trackNow(fd: FormData) {
  await requireStaff(['admin', 'editor']);
  const id = uuid.parse(fd.get('id'));
  const back = `/admin/review/t/${id}`;
  const [t] = await db()<{ slug: string }[]>`SELECT slug FROM tournaments WHERE id = ${id}`;
  if (!t) fail(back, 'Tournament not found');
  // Force a fresh read even if the pages look unchanged.
  await db()`UPDATE tournaments SET track_hash = NULL WHERE id = ${id}`;
  const r = await trackOnce({ slug: t.slug });
  const [after] = await db()<{ track_error: string | null }[]>`SELECT track_error FROM tournaments WHERE id = ${id}`;
  const note: string = 'skipped' in r && r.skipped ? r.skipped
    : after?.track_error ? `Couldn’t finish: ${after.track_error}`
    : 'applied' in r ? `Read the official sources: ${r.applied} change(s) applied, ${r.suggested} waiting for you.` : 'Done.';
  revalidatePath('/', 'layout');
  redirect(`${back}?note=${encodeURIComponent(note)}#tracking`);
}

const TOUR_FIELDS = ['name_original', 'level', 'starts_on', 'ends_on', 'venue', 'city', 'country_code', 'state_code', 'event_status', 'categories'];
const WINDOW_FIELDS = ['opens_at', 'closes_at', 'entry_fee_amount', 'entry_fee_currency', 'age_min', 'age_max', 'age_cutoff_date', 'eligibility_original', 'registration_url'];

/** Puts back the value an automatic update replaced. */
export async function revertUpdate(fd: FormData) {
  const staff = await requireStaff(['admin', 'editor']);
  const id = z.coerce.number().int().positive().parse(fd.get('update_id'));
  const [u] = await db()<{ tournament_id: string; window_id: string | null; field: string; old_value: string | null; evidence_url: string | null; status: string }[]>`
    SELECT tournament_id, window_id, field, old_value, evidence_url, status FROM tournament_updates WHERE id = ${id}`;
  if (!u) fail('/admin/review', 'Update not found');
  const back = `/admin/review/t/${u.tournament_id}`;
  if (u.status !== 'applied') fail(back, 'Only applied changes can be undone.');
  await withActor(staff.id, 'undid automatic update', async (tx) => {
    if (TOUR_FIELDS.includes(u.field)) {
      const v = u.field === 'categories' ? (u.old_value ? u.old_value.split(', ') : ['open']) : u.old_value;
      if (u.field === 'categories') await tx`UPDATE tournaments SET categories = ${v as string[]}::category_t[] WHERE id = ${u.tournament_id}`;
      else if (u.field === 'level' || u.field === 'event_status' || u.field === 'name_original') {
        if (v != null) await tx`UPDATE tournaments SET ${tx(u.field)} = ${v as string} WHERE id = ${u.tournament_id}`;
      } else await tx`UPDATE tournaments SET ${tx(u.field)} = ${v as string | null} WHERE id = ${u.tournament_id}`;
    } else if (WINDOW_FIELDS.includes(u.field) && u.window_id) {
      await tx`UPDATE registration_windows SET ${tx(u.field)} = ${u.old_value} WHERE id = ${u.window_id}`;
    } else if (u.field === 'document' && u.evidence_url) {
      await tx`UPDATE tournament_documents SET status = 'hidden' WHERE tournament_id = ${u.tournament_id} AND url = ${u.evidence_url}`;
    } else {
      throw new Error('This change can’t be undone automatically; edit the field instead.');
    }
    await tx`UPDATE tournament_updates SET status = 'reverted', reverted_by = ${staff.id} WHERE id = ${id}`;
  }).catch((e) => fail(back, String(e.message ?? e)));
  revalidatePath('/', 'layout');
  redirect(`${back}?saved=1#tracking`);
}
