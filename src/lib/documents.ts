/**
 * Important documents for a tournament: entry forms, prospectus, rules, schedules, circulars.
 * Staff add them by link, or the scanner suggests links found on the tournament's official
 * pages; nothing is shown publicly until staff approve it.
 */
import { db } from './db';
import { extractLinks, politeFetch } from '../../workers/fetcher';
import { decodeEntities } from './news/parse';

export const DOC_KINDS = ['entry_form', 'prospectus', 'rules', 'schedule', 'circular', 'eligibility', 'other'] as const;
export type DocKind = (typeof DOC_KINDS)[number];
export const isDocKind = (x: unknown): x is DocKind => typeof x === 'string' && (DOC_KINDS as readonly string[]).includes(x);

export interface TournamentDoc {
  id: string; kind: DocKind; title: string; url: string; url_host: string; file_type: string | null;
  status: 'suggested' | 'approved' | 'hidden'; found_on: string | null; created_at: Date;
}

export function listDocuments(tournamentId: string, all = false) {
  return db()<TournamentDoc[]>`
    SELECT id, kind, title, url, url_host, file_type, status, found_on, created_at FROM tournament_documents
     WHERE tournament_id = ${tournamentId} ${all ? db()`` : db()`AND status = 'approved'`}
     ORDER BY array_position(${DOC_KINDS as unknown as string[]}::text[], kind::text), created_at`;
}

/** Approved document counts per tournament, for the registration cards. */
export async function documentCounts(tournamentIds: string[]): Promise<Map<string, number>> {
  if (!tournamentIds.length) return new Map();
  const rows = await db()<{ tournament_id: string; n: number }[]>`
    SELECT tournament_id, count(*)::int AS n FROM tournament_documents
     WHERE tournament_id = ANY(${tournamentIds}::uuid[]) AND status = 'approved' GROUP BY 1`;
  return new Map(rows.map((r) => [r.tournament_id, r.n]));
}

export function fileType(url: string): string {
  const ext = /\.(pdf|docx?|xlsx?|pptx?|jpe?g|png)(?:$|[?#])/i.exec(url)?.[1]?.toLowerCase();
  if (!ext) return 'page';
  return ext.startsWith('doc') ? 'doc' : ext.startsWith('xls') ? 'xls' : ext.startsWith('ppt') ? 'ppt' : /jpe?g|png/.test(ext) ? 'image' : ext;
}

const KIND_WORDS: [DocKind, RegExp][] = [
  ['entry_form', /entry[ -]?form|application form|registration form|entry pack|nomination|प्रवेश पत्र|फॉर्म/i],
  ['prospectus', /prospectus|invitation|information pack|info pack|brochure|event guide/i],
  ['rules', /rules|regulations|terms (and|&) conditions|code of conduct|playing conditions|dress code|anti[- ]?doping/i],
  ['schedule', /schedule|draw|fixtures|timetable|calendar|programme|program\b|format/i],
  ['eligibility', /eligib|age (proof|certificate)|criteria|qualif/i],
  ['circular', /circular|notice|notification|announcement|letter|memo|सूचना|परिपत्र/i],
];
export function guessKind(text: string): DocKind {
  return KIND_WORDS.find(([, re]) => re.test(text))?.[0] ?? 'other';
}

const DOC_LINK = /\.(pdf|docx?|xlsx?)(?:$|[?#])/i;
const DOC_WORDS = /entry[ -]?form|application|prospectus|invitation|regulation|rules|terms|schedule|circular|notice|eligib|brochure|information pack|entry pack|playing conditions|code of conduct/i;

export interface FoundDoc { url: string; title: string; kind: DocKind; fileType: string }

/** Document links (PDFs, forms, rules, circulars…) on an official page. */
export function findDocumentLinks(html: string, pageUrl: string): FoundDoc[] {
  const out = new Map<string, FoundDoc>();
  for (const link of extractLinks(html, pageUrl)) {
    if (!/^https:\/\//.test(link.url)) continue;
    const text = decodeEntities(link.text).replace(/\s+/g, ' ').trim();
    if (!DOC_LINK.test(link.url) && !(DOC_WORDS.test(text) && text.length <= 120)) continue;
    const name = decodeURIComponent(link.url.split(/[?#]/)[0].split('/').pop() ?? '').replace(/[-_]+/g, ' ').replace(/\.\w+$/, '');
    const title = (text.length >= 4 ? text : name.length >= 2 ? name : 'Document').slice(0, 200);
    if (!out.has(link.url)) out.set(link.url, { url: link.url, title, kind: guessKind(`${title} ${name}`), fileType: fileType(link.url) });
  }
  return [...out.values()];
}

/** Reads the given official pages and stores document links on them as suggestions. */
/**
 * The tournament's poster or banner: the page's og:image / twitter:image, kept only when it is an
 * https image on the same site as the page, and not an obvious site logo or placeholder.
 */
export function pageImage(html: string, pageUrl: string): string | null {
  for (const name of ['og:image', 'og:image:secure_url', 'twitter:image']) {
    for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
      if (!new RegExp(`(property|name)=["']${name.replace(/:/g, '\\:')}["']`, 'i').test(tag)) continue;
      const raw = /content=("([^"]*)"|'([^']*)')/i.exec(tag)?.slice(2).find(Boolean);
      if (!raw) continue;
      try {
        const u = new URL(decodeEntities(raw.trim()), pageUrl);
        const site = (h: string) => h.replace(/^www\./, '').split('.').slice(-2).join('.');
        if (u.protocol !== 'https:' || site(u.hostname) !== site(new URL(pageUrl).hostname)) continue;
        if (/logo|favicon|placeholder|default|icon/i.test(u.pathname)) continue;
        return u.toString();
      } catch { /* bad url */ }
    }
  }
  return null;
}

export async function scanForDocuments(tournamentId: string, pages: string[]): Promise<{ checked: number; found: number; failed: string[] }> {
  const sql = db();
  let found = 0; const failed: string[] = [];
  for (const page of [...new Set(pages)].filter((p) => /^https:\/\//.test(p))) {
    const res = await politeFetch(page, null, 2, 15_000);
    if (!res.ok) { failed.push(page); continue; }
    const img = pageImage(res.text, res.finalUrl);
    if (img) await sql`UPDATE tournaments SET image_url = coalesce(image_url, ${img}) WHERE id = ${tournamentId}`;
    for (const d of findDocumentLinks(res.text, res.finalUrl)) {
      const rows = await sql`
        INSERT INTO tournament_documents (tournament_id, kind, title, url, file_type, status, found_on)
        VALUES (${tournamentId}, ${d.kind}::doc_kind_t, ${d.title}, ${d.url}, ${d.fileType}, 'suggested', ${page})
        ON CONFLICT (tournament_id, url) DO NOTHING RETURNING id`;
      found += rows.length;
    }
  }
  return { checked: pages.length, found, failed };
}
