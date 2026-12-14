/** Public Bluesky posts. The public API needs no key and its robots.txt allows reading. */
import { politeFetch } from '../../../workers/fetcher';
import { safeUrl } from '../news/parse';

export interface BskyPost {
  id: string; url: string; text: string; createdAt: Date | null; language: string | null;
  author: { handle: string; name: string; avatar: string | null };
  images: { thumb: string; full: string; alt: string }[];
  link: { url: string; title: string; description: string; thumb: string | null } | null;
  videoThumb: string | null;
  likes: number; reposts: number; replies: number;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function media(embed: any): Pick<BskyPost, 'images' | 'link' | 'videoThumb'> {
  const out: Pick<BskyPost, 'images' | 'link' | 'videoThumb'> = { images: [], link: null, videoThumb: null };
  if (!embed) return out;
  const type = String(embed.$type ?? '');
  if (type.startsWith('app.bsky.embed.recordWithMedia')) return media(embed.media);
  if (type.startsWith('app.bsky.embed.images')) {
    out.images = (embed.images ?? []).slice(0, 4).map((i: any) => ({ thumb: safeUrl(i.thumb, true), full: safeUrl(i.fullsize, true), alt: String(i.alt ?? '').slice(0, 300) }))
      .filter((i: any) => i.thumb && i.full);
  } else if (type.startsWith('app.bsky.embed.external')) {
    const e = embed.external ?? {};
    const url = safeUrl(e.uri);
    if (url) out.link = { url, title: String(e.title ?? '').slice(0, 200), description: String(e.description ?? '').slice(0, 300), thumb: safeUrl(e.thumb, true) };
  } else if (type.startsWith('app.bsky.embed.video')) {
    out.videoThumb = safeUrl(embed.thumbnail, true);
  }
  return out;
}

export async function authorFeed(handle: string, sourceId: string): Promise<BskyPost[] | null> {
  const url = `https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?${new URLSearchParams({ actor: handle, limit: '30', filter: 'posts_no_replies' })}`;
  const res = await politeFetch(url, sourceId, 2);
  if (!res.ok) return null;
  let feed: any[] = [];
  try { feed = JSON.parse(res.text).feed ?? []; } catch { return null; }
  return feed
    .filter((f) => !f.reason)                       // skip reposts of other people's posts
    .map((f) => {
      const p = f.post ?? {};
      const rkey = String(p.uri ?? '').split('/').pop() ?? '';
      const author = p.author ?? {};
      return {
        id: String(p.uri ?? ''),
        url: `https://bsky.app/profile/${encodeURIComponent(author.handle ?? handle)}/post/${encodeURIComponent(rkey)}`,
        text: String(p.record?.text ?? '').slice(0, 3000),
        createdAt: p.record?.createdAt ? new Date(p.record.createdAt) : null,
        language: Array.isArray(p.record?.langs) ? String(p.record.langs[0] ?? '').slice(0, 2) || null : null,
        author: { handle: String(author.handle ?? handle), name: String(author.displayName || author.handle || handle), avatar: safeUrl(author.avatar, true) },
        ...media(p.embed),
        likes: Number(p.likeCount ?? 0), reposts: Number(p.repostCount ?? 0), replies: Number(p.replyCount ?? 0),
      };
    })
    .filter((p) => p.id && rkey(p.url));
}
const rkey = (url: string) => !url.endsWith('/post/');
