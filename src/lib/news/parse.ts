/** Pure functions: turn RSS / GDELT responses into stories, and categorise them. */
import { XMLParser } from 'fast-xml-parser';

export interface RawStory {
  title: string;
  url: string;
  summary: string | null;
  image: string | null;
  publishedAt: Date | null;
  /** Only set by GDELT, where each story has its own publisher. */
  domain?: string;
  country?: string;
}

export type NewsType = 'news' | 'result' | 'transfer_ranking' | 'opinion';

const SUMMARY_MAX = 600; // matches the CHECK constraint on items.summary_original

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', pound: '£', euro: '€',
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, e: string) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return NAMED[e.toLowerCase()] ?? whole;
  });
}

/** HTML fragment → short plain-text summary, without feed boilerplate. */
export function toSummary(html: string): string | null {
  let s = decodeEntities(html)
    .replace(/<(script|style|figure|figcaption)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/li>/gi, '. ')
    .replace(/<[^>]+>/g, ' ');
  s = decodeEntities(s)
    .replace(/The post .{0,300}? appeared first on .*$/s, '')
    .replace(/Continue reading\.{0,3}\s*$/i, '')
    .replace(/\s*\[\s*Read More[.… ]*\]\s*$/i, '…')
    .replace(/\[\s*(\.\.\.|…)\s*\]/g, '…')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\.{2}(?!\.)/g, '.')
    .trim();
  if (s.length < 20) return null;
  if (s.length <= SUMMARY_MAX) return s;
  const cut = s.slice(0, SUMMARY_MAX - 1);
  const sentence = cut.lastIndexOf('. ');
  return sentence > 250 ? cut.slice(0, sentence + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…';
}

/** Accepts only public http(s) addresses, upgraded to https for images. */
export function safeUrl(raw: unknown, forceHttps = false): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const u = new URL(decodeEntities(raw.trim()));
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    const h = u.hostname;
    if (!h.includes('.') || /^[\d.]+$/.test(h) || h.startsWith('[') || /\.(local|internal|localhost)$/.test(h)) return null;
    if (forceHttps) u.protocol = 'https:';
    return u.toString();
  } catch {
    return null;
  }
}

function bigger(image: string): string {
  // BBC feeds link a 240px thumbnail; the same image exists at 976px.
  return image.replace(/(ichef\.bbci\.co\.uk\/ace\/standard\/)240\//, '$1976/');
}

type Node = Record<string, unknown>;
const list = (x: unknown): Node[] => (Array.isArray(x) ? x : x ? [x] : []) as Node[];
const text = (x: unknown): string =>
  typeof x === 'string' ? x : x && typeof x === 'object' ? String((x as Node)['#text'] ?? '') : '';

function pickImage(item: Node, html: string): string | null {
  const media = [...list(item['media:content']), ...list(item['media:thumbnail']),
    ...list(item['media:group']).flatMap((g) => list(g['media:content']))]
    .filter((m) => m['@url'] && !/^(video|audio)/.test(String(m['@type'] ?? m['@medium'] ?? '')))
    .sort((a, b) => Number(b['@width'] ?? 0) - Number(a['@width'] ?? 0));
  const enclosure = list(item['enclosure']).find((e) => String(e['@type'] ?? '').startsWith('image'));
  const inline = [...decodeEntities(html).matchAll(/<img\b[^>]*?\ssrc=["']([^"']+)["']/gi)]
    .map((m) => m[1])
    .find((src) => !/gravatar|emoji|s\.w\.org|pixel|feedburner|\.gif(\?|$)/i.test(src));
  const url = safeUrl(media[0]?.['@url'] ?? enclosure?.['@url'] ?? inline, true);
  return url ? bigger(url) : null;
}

export function parseRss(xml: string): RawStory[] {
  // Entities are decoded by us, which also avoids expansion limits on large feeds.
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@', processEntities: false, parseTagValue: false });
  const doc = parser.parse(xml) as { rss?: { channel?: Node } };
  return list(doc.rss?.channel?.['item']).flatMap((item) => {
    const title = decodeEntities(text(item['title'])).replace(/\s+/g, ' ').trim();
    const url = safeUrl(text(item['link']));
    if (!title || !url) return [];
    const description = text(item['description']);
    const content = text(item['content:encoded']);
    const date = new Date(text(item['pubDate']));
    return [{
      title, url,
      summary: toSummary(description) ?? toSummary(content),
      image: pickImage(item, `${description} ${content}`),
      publishedAt: Number.isNaN(date.getTime()) ? null : date,
    }];
  });
}

export function parseGdelt(json: string): RawStory[] {
  let data: { articles?: Record<string, string>[] };
  try { data = JSON.parse(json); } catch { return []; } // GDELT answers errors in plain text
  return (data.articles ?? []).flatMap((a) => {
    const url = safeUrl(a.url);
    // GDELT titles have spaces around punctuation: "snooker : Trump wins , again".
    const title = decodeEntities(a.title ?? '').replace(/\s+([,.:;!?%])/g, '$1').replace(/\s+/g, ' ').trim();
    if (!url || !title) return [];
    const d = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/.exec(a.seendate ?? '');
    return [{
      title, url, summary: null,
      image: safeUrl(a.socialimage, true),
      publishedAt: d ? new Date(`${d[1]}-${d[2]}-${d[3]}T${d[4]}:${d[5]}:${d[6]}Z`) : null,
      domain: a.domain?.replace(/^www\./, ''),
      country: a.sourcecountry,
    }];
  });
}

interface WpPost {
  title?: { rendered?: string }; excerpt?: { rendered?: string }; link?: string; date_gmt?: string;
  _embedded?: { 'wp:featuredmedia'?: { source_url?: string }[] };
}

/** WordPress sites without an RSS feed still list their posts as JSON. */
export function parseWordpress(json: string): RawStory[] {
  let posts: WpPost[];
  try { posts = JSON.parse(json); } catch { return []; }
  if (!Array.isArray(posts)) return [];
  return posts.flatMap((p) => {
    const title = decodeEntities(p.title?.rendered ?? '').replace(/\s+/g, ' ').trim();
    const url = safeUrl(p.link);
    if (!title || !url) return [];
    const date = new Date(`${p.date_gmt}Z`);
    return [{
      title, url,
      summary: toSummary(p.excerpt?.rendered ?? ''),
      image: safeUrl(p._embedded?.['wp:featuredmedia']?.[0]?.source_url, true),
      publishedAt: Number.isNaN(date.getTime()) ? null : date,
    }];
  });
}

const SNOOKER = /snooker|स्नूकर|\bcueists?\b|ronnie o.?sullivan|judd trump|pankaj advani|wu yize|zhao xintong|ding junhui|kyren wilson/i;
export const isAboutSnooker = (s: string) => SNOOKER.test(s);

const INDIA = /\bindians?\b|\bindia\b|pankaj advani|aditya mehta|brijesh damani|ishpreet|sourav kothari|laxman rawat|\bbsfi\b|bengaluru|mumbai|hyderabad|chennai|\bpune\b|\bdelhi\b|kolkata/i;
export const mentionsIndia = (s: string) => INDIA.test(s);

/** Keyword categorisation from the headline. Anything unclear stays "news". */
export function categorise(title: string): NewsType {
  const t = title.toLowerCase();
  if (/\b(draw|schedule|preview|how to watch|prize money|tv times|enter now|entries|to face|set to play)\b/.test(t)) return 'news';
  if (/\b(opinion|column|interview|exclusive|analysis|explained|remembers|reflects|what .+ said)\b/.test(t)) return 'opinion';
  if (/\b(beats?|beaten|wins?|winning|won|defeats?|victory|victories|knock(s|ed)? out|through to|into (the )?(final|semi|quarter|last)\S*|reach(es)?|advances?|crash(es)? out|dumped out|ousts?|eliminated|clinch(es)?|captures?|claims? .*(title|crown)|seals?|edges?|overcomes?|holds? off|thrash(es)?|whitewash(es)?|stuns?|triumphs?)\b/.test(t)
      || /\b\d{1,2}-\d{1,2}\b/.test(t)) return 'result';
  if (/\b(rankings?(?! event)|ranking list|world number|world no\.?|seedings?|tour cards?|relegat\w*|turns? pro(fessional)?|money list)\b/.test(t)) return 'transfer_ranking';
  if (/\b(says?|admits?|reveals?|claims?|insists?|believes?|slams?|hits out|opens up|warns?)\b/.test(t)
      || /(^|[:\-–] )[‘'“"].{8,}[’'”"]/.test(title)) return 'opinion'; // headline built around a quote
  return 'news';
}
