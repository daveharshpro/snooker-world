/**
 * Machine translation with a snooker glossary.
 *
 * Glossary terms are swapped for placeholder tokens before translation and
 * replaced with the approved rendering afterwards, so "century", "Triple Crown"
 * and player names come out right. Results are cached by source-text hash.
 */
import { createHash } from 'node:crypto';
import type postgres from 'postgres';
import { db } from './db';
import { LANG_CODES, type Lang } from './i18n';

export function translationEnabled() {
  return process.env.TRANSLATE_PROVIDER === 'google' && !!process.env.GOOGLE_TRANSLATE_API_KEY;
}

export const sourceHash = (s: string) => createHash('sha256').update(s).digest();

async function googleTranslate(texts: string[], from: string, to: string): Promise<string[]> {
  const res = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${process.env.GOOGLE_TRANSLATE_API_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: texts, source: from, target: to, format: 'text' }),
  });
  if (!res.ok) throw new Error(`Translate API ${res.status}`);
  const j = (await res.json()) as { data: { translations: { translatedText: string }[] } };
  return j.data.translations.map((t) => t.translatedText);
}

interface Term { term_en: string; rendering: string; keep_latin: boolean }

function protect(text: string, terms: Term[]) {
  const map: string[] = [];
  let out = text;
  // Longest terms first so "Triple Crown" wins over "Crown".
  for (const term of [...terms].sort((a, b) => b.term_en.length - a.term_en.length)) {
    const re = new RegExp(`\\b${term.term_en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    out = out.replace(re, () => { map.push(term.keep_latin ? term.term_en : term.rendering); return `[[${map.length - 1}]]`; });
  }
  return { out, map };
}
const restore = (text: string, map: string[]) => text.replace(/\[\[\s*(\d+)\s*\]\]/g, (_, i) => map[Number(i)] ?? '');

/**
 * Translate one field of one entity into every other supported language and
 * store the results. Low-confidence results (placeholders lost) go to review.
 */
export async function translateField(opts: {
  entityType: string; entityId: string; field: string; text: string; sourceLang: Lang; tx?: postgres.TransactionSql;
}) {
  if (!translationEnabled()) return { done: 0, skipped: 'Translation provider not configured' };
  const sql = opts.tx ?? db();
  const hash = sourceHash(opts.text);
  let done = 0;
  for (const target of LANG_CODES.filter((l) => l !== opts.sourceLang)) {
    const cached = await sql`SELECT 1 FROM translations WHERE entity_type = ${opts.entityType} AND entity_id = ${opts.entityId}
      AND field_name = ${opts.field} AND target_lang = ${target}::lang_t AND source_hash = ${hash}`;
    if (cached.length) continue;
    const terms = await sql<Term[]>`SELECT term_en, rendering, keep_latin FROM glossary_terms WHERE lang = ${target}::lang_t`;
    const { out, map } = protect(opts.text, terms);
    const [translated] = await googleTranslate([out], opts.sourceLang, target);
    const placeholdersKept = map.every((_, i) => new RegExp(`\\[\\[\\s*${i}\\s*\\]\\]`).test(translated));
    const final = restore(translated, map);
    const confidence = placeholdersKept ? 0.85 : 0.4;
    await sql`INSERT INTO translations (entity_type, entity_id, field_name, source_lang, target_lang, source_hash, text, provider, confidence, review_status)
      VALUES (${opts.entityType}, ${opts.entityId}, ${opts.field}, ${opts.sourceLang}::lang_t, ${target}::lang_t, ${hash}, ${final},
              'google', ${confidence}, ${placeholdersKept ? 'auto' : 'needs_review'}::review_status_t)
      ON CONFLICT DO NOTHING`;
    done++;
  }
  return { done };
}
