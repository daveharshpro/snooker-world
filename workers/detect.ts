/**
 * Detection: polls each active official source's feed/calendar page, stores
 * new official notices, and puts anything that looks like an entry window into
 * the admin review queue as "detected". Nothing here is ever published directly.
 */
import { db } from '../src/lib/db';
import { politeFetch, extractLinks, canonicalUrl, htmlToText } from './fetcher';
import { decodeEntities } from '../src/lib/news/parse';
import { publishTournament } from './publish';
import { RESULT_WORDS, isJunkName, readDates } from '../src/lib/tracking/rules';

const ENTRY_WORDS = /\b(entr(y|ies)|register|registration|enter now|entry form|invitation|entry pack|closing date|tournament information|prospectus|circular)\b|प्रवेश|पंजीकरण|नामांकन|नोंदणी/i;
const SNOOKER_WORDS = /snooker|q tour|q school|6[- ]?red|billiards|स्नूकर/i;
/** Sites that only cover snooker: their posts don't have to say "snooker" to count. */
const SNOOKER_ONLY = /(^|\.)(wpbsa\.com|worldsnookerfederation\.org|womenssnooker\.com|wdbs\.info|seniorssnooker\.com|epsb\.co\.uk|wst\.tv|snookerscores\.net)$/;

/**
 * Candidate entry links on a source page or RSS/Atom feed. In a feed, a post counts once, by its
 * title and link. A post that isn't an entry notice itself (a results round-up, say) can still
 * point to one: its "Enter …" links to SnookerScores events count, with the post title for context.
 */
export interface Candidate { url: string; text: string; published?: Date | null }

/**
 * Event headings on an official web page (KSBA, Rajasthan): a heading that names a tournament
 * ("The National Billiards and Snooker Championships 2026") counts as its announcement, with
 * the page as its source. ?event= keeps several events on one page apart.
 */
export function headingCandidates(html: string, pageUrl: string): Candidate[] {
  const out: Candidate[] = [];
  for (const [, , inner] of html.matchAll(/<(h[1-5]|strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const text = decodeEntities(htmlToText(inner)).replace(/\s+/g, ' ').trim();
    if (text.length < 12 || text.length > 140 || isJunkName(text)) continue;
    if (!/\b(championships?|tournament|ranking|open|classic|cup|nationals|league)\b/i.test(text) || !SNOOKER_WORDS.test(text) && !/15 ?red|6 ?red/i.test(text)) continue;
    if (!/\b20\d{2}\b/.test(text)) continue; // only events that name their year
    const u = new URL(pageUrl);
    u.searchParams.set('event', text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60));
    if (!out.some((c) => c.url === u.toString())) out.push({ url: u.toString(), text });
  }
  return out;
}

export function candidateLinks(text: string, finalUrl: string): Candidate[] {
  if (!/^\s*(<\?xml[^>]*>\s*)?<(rss|feed)\b/i.test(text)) return [...extractLinks(text, finalUrl), ...headingCandidates(text, finalUrl)];
  const out: Candidate[] = [];
  for (const [, item] of text.matchAll(/<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi)) {
    const cdata = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
    const title = decodeEntities(htmlToText(cdata(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(item)?.[1] ?? '')));
    const link = cdata(/<link[^>]*>([^<]+)<\/link>/i.exec(item)?.[1] ?? /<link[^>]*href=["']([^"']+)/i.exec(item)?.[1] ?? '').trim();
    const pub = /<(?:pubDate|published|updated)>([^<]+)</i.exec(item)?.[1];
    const published = pub && !Number.isNaN(Date.parse(pub)) ? new Date(pub) : null;
    let postUrl = '';
    try { postUrl = link ? canonicalUrl(new URL(decodeEntities(link), finalUrl).toString()) : ''; } catch { /* bad link */ }
    if (postUrl && ENTRY_WORDS.test(title)) { out.push({ url: postUrl, text: title.slice(0, 300), published }); continue; }
    const body = cdata(/<content:encoded>([\s\S]*?)<\/content:encoded>/i.exec(item)?.[1] ?? /<content[^>]*>([\s\S]*?)<\/content>/i.exec(item)?.[1] ?? '');
    for (const l of extractLinks(/<a\b/i.test(body) ? body : decodeEntities(body), finalUrl)) {
      if (/\b(enter|entry|entries|register)\b/i.test(l.text) && /snookerscores\.net\/(tournament-manager|events)\//.test(l.url))
        out.push({ url: canonicalUrl(l.url), text: `${title} – ${l.text}`.slice(0, 300), published });
    }
  }
  return out;
}

/** Whether a link on a source looks like a current entry notice worth putting in the queue. */
export function isEntryCandidate(link: { url: string; text: string }, sourceHost: string): 'yes' | 'old' | 'no' {
  const h = new URL(link.url).hostname;
  const sameSite = h.endsWith(sourceHost.replace(/^www\./, '')) || /snookerscores\.net$/.test(h);
  if (!sameSite || link.text.length < 8) return 'no';
  const manager = /tournament-manager\/|\/events\/|entry-packs\//.test(link.url) || /[?&]event=/.test(link.url);
  const looksLikeEntry = ENTRY_WORDS.test(link.text) || ENTRY_WORDS.test(link.url) || manager;
  const snooker = SNOOKER_ONLY.test(h) || SNOOKER_ONLY.test(sourceHost) || SNOOKER_WORDS.test(link.text) || SNOOKER_WORDS.test(link.url) || manager;
  if (!looksLikeEntry || !snooker) return 'no';
  // A results story ("X wins…") is not an entry notice, unless it links to the next event's entry page.
  const head = link.text.split(' – ')[0];
  if ((RESULT_WORDS.test(head) && !/snookerscores\.net/.test(h)) || isJunkName(head)) return 'no';
  return isPastNotice(`${link.text} ${decodeURIComponent(link.url)}`) ? 'old' : 'yes';
}

/**
 * Only current registrations: a link that names years is skipped when everything it names is
 * already over, so archived entry notices never reach the queue. A plain year (2024) is over
 * once it has ended; a season (2025/26, 2025-26) once July of its second year has begun.
 */
export function isPastNotice(text: string, now = new Date()): boolean {
  const year = now.getFullYear(), month = now.getMonth(); // 0 = January
  let named = false;
  for (const m of text.matchAll(/\b(20\d\d)(?:\s*[/-]\s*(\d{2}))?\b/g)) {
    named = true;
    const end = m[2] ? Number(m[1].slice(0, 2) + m[2]) : Number(m[1]);
    const over = m[2] ? end < year || (end === year && month >= 6) : end < year;
    if (!over) return false;
  }
  return named;
}

export async function detectOnce(opts: { sourceSlug?: string } = {}) {
  const sql = db();
  const sources = await sql<{ id: string; slug: string; feed_url: string; region: string; language: string }[]>`
    SELECT id, slug, feed_url, region, languages[1]::text AS language FROM sources
     WHERE active AND is_official AND feed_url IS NOT NULL
       AND (last_fetch_at IS NULL OR last_fetch_at < now() - make_interval(mins => poll_minutes))
       ${opts.sourceSlug ? sql`AND slug = ${opts.sourceSlug}` : sql``}`;
  let detected = 0, skippedOld = 0;
  for (const s of sources) {
    const res = await politeFetch(s.feed_url, s.id);
    if (!res.ok) continue;
    const host = new URL(s.feed_url).hostname;
    const seen = new Set<string>();
    for (const link of candidateLinks(res.text, res.finalUrl)) {
      const verdict = isEntryCandidate(link, host);
      if (verdict === 'old') skippedOld++;
      if (verdict !== 'yes' || seen.has(canonicalUrl(link.url))) continue;
      seen.add(canonicalUrl(link.url));
      const canon = canonicalUrl(link.url);
      const inserted = await sql<{ id: string }[]>`
        INSERT INTO items (source_id, type, url, canonical_url, title_original, language, region, status)
        VALUES (${s.id}, 'official_notice', ${link.url}, ${canon}, ${link.text}, ${s.language}::lang_t, ${s.region}::region_t, 'hidden_admin')
        -- A link the news feed stored first must still be checked here, once.
        ON CONFLICT (canonical_hash) DO UPDATE SET tags = array_append(items.tags, 'entry_checked')
          WHERE items.type <> 'official_notice' AND NOT ('entry_checked' = ANY(items.tags))
        RETURNING id`;
      if (!inserted.length) {
        // Seen before: if this link now comes with dates (a season schedule), fill in a listing that lacks them.
        const dts = readDates(link.text);
        if (dts.startsOn) await sql`
          UPDATE tournaments t SET starts_on = ${dts.startsOn}, ends_on = ${dts.endsOn}
            FROM registration_windows w
           WHERE w.tournament_id = t.id AND w.source_url = ${link.url} AND t.starts_on IS NULL AND t.verify_status = 'verified'`;
        continue;
      }
      const known = await sql`SELECT 1 FROM registration_windows WHERE source_url = ${link.url} OR registration_url = ${link.url}
                               UNION SELECT 1 FROM tournaments WHERE official_url = ${link.url}`;
      if (known.length) continue;
      const tid = await createDetected(s.id, s.region, s.slug, link.text, link.url);
      // Live straight away: read the official page and publish it, labelled with its source.
      await publishTournament(tid, { title: link.text, publishedAt: link.published ?? null });
      detected++;
    }
  }
  const fromNews = await detectFromNews();
  return { sources: sources.length, detected, fromNews, skippedOld, at: new Date().toISOString() };
}

async function createDetected(sourceId: string, region: string, sourceSlug: string, title: string, url: string): Promise<string> {
  const sql = db();
  return sql.begin(async (tx) => {
    const [t] = await tx<{ id: string }[]>`
      INSERT INTO tournaments (slug, name_original, level, region, source_id, verify_status, review_note)
      VALUES (${'detected-' + Math.random().toString(36).slice(2, 10)}, ${title.slice(0, 200)}, 'other', ${region}::region_t, ${sourceId}, 'pending_review',
              ${'Detected on ' + sourceSlug + ' on ' + new Date().toISOString().slice(0, 10)})
      RETURNING id`;
    await tx`INSERT INTO registration_windows (tournament_id, source_id, source_url, verify_status)
      VALUES (${t.id}, ${sourceId}, ${url}, 'detected')`;
    return t.id;
  });
}

const ANNOUNCE = /\b(to host|will host|to be held|will be held|set to (host|begin|start)|from (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d|entries (open|invited)|announced|to stage|kick(s)? off|gets? under ?way)\b/i;
const RESULT = /\b(wins?|won|beats?|clinch(es)?|crowned|lifts?|retains?|defeats?|stuns?|loses?|lost|champion\b|title\b|final(s)?\b(?! from)|ousts?|edge[sd]?)/i;

/**
 * Indian tournaments announced in Indian news (BSFI and state events are rarely posted online):
 * a headline like "Bengaluru to host National Billiards and Snooker Championships from December 20"
 * becomes the tournament's announcement, with the report as its source.
 */
export async function detectFromNews() {
  const sql = db();
  const items = await sql<{ id: string; url: string; title: string; source_id: string; slug: string; published_at: Date | null }[]>`
    SELECT i.id, i.url, i.title_original AS title, i.source_id, s.slug, i.published_at
      FROM items i JOIN sources s ON s.id = i.source_id
     WHERE s.active AND s.region = 'india' AND i.type IN ('news','official_notice') AND i.status = 'visible'
       AND i.published_at > now() - interval '45 days'
       AND NOT ('tournament_checked' = ANY(i.tags))`;
  let found = 0;
  for (const it of items) {
    await sql`UPDATE items SET tags = array_append(tags, 'tournament_checked') WHERE id = ${it.id}`;
    if (!ANNOUNCE.test(it.title) || RESULT.test(it.title) || !/billiards|snooker|cue ?sports|cueists?/i.test(it.title)) continue;
    const m = /(?:host|hosts|hosting|stage|for|in|at)\s+(?:the\s+)?((?:(?:[A-Z0-9][\w'’&.-]*|and|of|&)\s+){0,9}?(?:Championships?|Tournament|Open|Classic|Cup|Nationals|Ranking\s+\w+))/.exec(it.title);
    const year = (it.published_at ?? new Date()).getFullYear();
    const name = m ? (/\b20\d{2}\b/.test(m[1]) ? m[1] : `${m[1]} ${year}`) : it.title;
    const tid = await createDetected(it.source_id, 'india', it.slug, name, it.url);
    await publishTournament(tid, { title: name, publishedAt: it.published_at });
    found++;
  }
  return found;
}
