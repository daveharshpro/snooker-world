/**
 * Loads config/sources.yaml and config/candidates.yaml into the database and
 * creates the first admin account. Safe to run more than once.
 *
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:seed
 */
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import bcrypt from 'bcryptjs';
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL!, { max: 2 });

type Src = { slug: string; name: string; kind: string; homepage_url: string; feed_url?: string; languages?: string[]; region: string;
  country_code?: string; state_code?: string | null; trust_tier?: number; poll_minutes?: number; live_poll_minutes?: number;
  pre_check?: string; hold?: boolean };

async function main() {
  const cfg = parse(readFileSync('config/sources.yaml', 'utf8'));
  const cands = parse(readFileSync('config/candidates.yaml', 'utf8'));

  // ---- admin ----
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const pw = process.env.ADMIN_PASSWORD;
  if (!email || !pw || pw.length < 12) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) to seed.');
  const [admin] = await sql<{ id: string }[]>`
    INSERT INTO staff_users (email, display_name, role, password_hash)
    VALUES (${email}, ${email.split('@')[0]}, 'admin', ${await bcrypt.hash(pw, 12)})
    ON CONFLICT (email) DO UPDATE SET role = 'admin' RETURNING id`;

  // ---- sources + organisations ----
  const upsertSource = async (s: Src, isOfficial: boolean, active: boolean) => {
    const [row] = await sql<{ id: string }[]>`
      INSERT INTO sources (slug, name, kind, homepage_url, feed_url, languages, region, country_code, state_code, is_official,
                           trust_tier, poll_minutes, live_poll_minutes, pre_check, hold, active)
      VALUES (${s.slug}, ${s.name}, ${s.kind}::source_kind_t, ${s.homepage_url}, ${s.feed_url ?? null},
              ${(s.languages ?? ['en'])}::lang_t[], ${s.region}::region_t, ${s.country_code ?? null}, ${s.state_code ?? null},
              ${isOfficial}, ${s.trust_tier ?? 3}, ${s.poll_minutes ?? 60}, ${s.live_poll_minutes ?? null},
              ${s.pre_check ?? null}, ${s.hold ?? false}, ${active})
      ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, homepage_url = EXCLUDED.homepage_url, feed_url = EXCLUDED.feed_url,
        pre_check = EXCLUDED.pre_check, updated_at = now()
      RETURNING id`;
    return row.id;
  };
  const orgIds: Record<string, string> = {};
  const upsertOrg = async (slug: string, name: string, sourceId: string, region: string, country?: string, state?: string | null, site?: string) => {
    const existing = await sql<{ id: string }[]>`SELECT id FROM organisations WHERE source_id = ${sourceId}`;
    orgIds[slug] = existing[0]?.id ?? (await sql<{ id: string }[]>`
      INSERT INTO organisations (name, source_id, region, country_code, state_code, website_url)
      VALUES (${name}, ${sourceId}, ${region}::region_t, ${country ?? null}, ${state ?? null}, ${site ?? null}) RETURNING id`)[0].id;
  };
  const sourceIds: Record<string, string> = {};

  for (const s of cfg.official as Src[]) {
    sourceIds[s.slug] = await upsertSource(s, true, false); // off until a person checks the URL
    await upsertOrg(s.slug, s.name, sourceIds[s.slug], s.region, s.country_code, s.state_code, s.homepage_url);
  }
  for (const a of cfg.state_associations as { slug: string; name: string; state_code: string | null; profile: string }[]) {
    const id = await upsertSource({
      slug: a.slug, name: a.name, kind: 'official_body', homepage_url: a.profile, region: 'india', country_code: 'IN',
      state_code: a.state_code, trust_tier: 2, poll_minutes: 240,
      pre_check: 'Listed as a BSFI affiliate on bsfi.net/affiliates (2026-12-11). This is the BSFI profile page, not the association’s own site. Find its own website or official social account before switching on.',
    }, true, false);
    sourceIds[a.slug] = id;
    await upsertOrg(a.slug, a.name, id, 'india', 'IN', a.state_code);
  }
  for (const s of cfg.secondary as Src[]) sourceIds[s.slug] = await upsertSource(s, false, true);

  for (const [org, hosts] of Object.entries(cfg.official_hosts as Record<string, string[]>)) {
    for (const h of hosts) {
      await sql`INSERT INTO official_hosts (organisation_id, host, added_by) VALUES (${orgIds[org]}, ${h}, ${admin.id}) ON CONFLICT DO NOTHING`;
    }
  }

  // ---- glossary ----
  const gl = parse(readFileSync('config/glossary.yaml', 'utf8')) as { terms: Record<string, string | boolean>[] };
  const LANGS = ['hi', 'en', 'mr', 'ta', 'te', 'bn', 'kn', 'ml', 'gu', 'pa'];
  for (const term of gl.terms) {
    for (const lang of LANGS.filter((l) => l !== 'en')) {
      const keep = term.keep_latin === true;
      const rendering = keep ? String(term.en) : (term[lang] as string | undefined);
      if (!rendering) continue;
      await sql`INSERT INTO glossary_terms (term_en, kind, lang, rendering, keep_latin, notes)
        VALUES (${String(term.en)}, 'term', ${lang}::lang_t, ${rendering}, ${keep}, 'Starter glossary: needs native-speaker review')
        ON CONFLICT (term_en, lang) DO NOTHING`;
    }
  }

  // ---- review-queue candidates ----
  for (const c of cands) {
    const t = c.tournament;
    const existing = await sql`SELECT id FROM tournaments WHERE slug = ${t.slug}`;
    if (existing.length) { console.log('skip (exists):', t.slug); continue; }
    const [tour] = await sql<{ id: string }[]>`
      INSERT INTO tournaments (slug, name_original, name_lang, level, categories, region, country_code, state_code, city, venue,
                               organiser_id, starts_on, ends_on, timezone, official_url, source_id, verify_status, review_note)
      VALUES (${t.slug}, ${t.name}, 'en', ${t.level}::event_level_t, ${t.categories}::category_t[], ${t.region}::region_t,
              ${t.country_code ?? null}, ${t.state_code ?? null}, ${t.city ?? null}, ${t.venue ?? null}, ${orgIds[t.organiser] ?? null},
              ${t.starts_on ?? null}, ${t.ends_on ?? null}, ${t.timezone ?? 'Asia/Kolkata'}, ${t.official_url ?? null},
              ${sourceIds[t.source]}, 'pending_review', ${c.note ?? 'Found during Phase 1 research (2026-12-11).'})
      RETURNING id`;
    const evidenceUrl = c.window?.source_url ?? t.source_url ?? t.official_url;
    if (c.window) {
      const w = c.window;
      const [win] = await sql<{ id: string }[]>`
        INSERT INTO registration_windows (tournament_id, label, closes_at, entry_fee_amount, entry_fee_currency, eligibility_original,
                                          eligibility_lang, registration_url, source_id, source_url, verify_status, review_note)
        VALUES (${tour.id}, ${w.label ?? null}, ${w.closes_at ?? null}, ${w.entry_fee_amount ?? null}, ${w.entry_fee_currency ?? null},
                ${w.eligibility ?? null}, 'en', ${w.registration_url ?? null}, ${sourceIds[w.source]}, ${w.source_url}, 'pending_review',
                ${'Found during Phase 1 research (2026-12-11). Open the evidence links and check every field before verifying.'})
        RETURNING id`;
      for (const [field, excerpt] of Object.entries(c.evidence ?? {})) {
        const value = field === 'closes_at' ? String(w.closes_at) : field === 'entry_fee_amount' ? `${w.entry_fee_amount} ${w.entry_fee_currency}`
          : field === 'starts_on' ? `${t.starts_on} to ${t.ends_on ?? '?'}` : field === 'eligibility' ? 'see eligibility' : '';
        const entity = field === 'starts_on' ? ['tournament', tour.id] : ['registration_window', win.id];
        await sql`INSERT INTO field_evidence (entity_type, entity_id, field_name, value_text, evidence_url, evidence_excerpt)
          VALUES (${entity[0]}, ${entity[1]}, ${field}, ${value || '—'}, ${evidenceUrl}, ${String(excerpt).slice(0, 300)})`;
      }
    } else {
      for (const [field, excerpt] of Object.entries(c.evidence ?? {})) {
        await sql`INSERT INTO field_evidence (entity_type, entity_id, field_name, value_text, evidence_url, evidence_excerpt)
          VALUES ('tournament', ${tour.id}, ${field}, ${`${t.starts_on ?? ''}${t.ends_on ? ' to ' + t.ends_on : ''}` || '—'}, ${evidenceUrl}, ${String(excerpt).slice(0, 300)})`;
      }
    }
    console.log('queued:', t.slug);
  }
  console.log('Seed complete. Sign in at /admin with', email);
  await sql.end();
}

main().catch(async (e) => { console.error(e); await sql.end(); process.exit(1); });
