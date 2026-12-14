/** Recognises a post link pasted by staff and says which platform it is from. */
import type { CuratedPlatform } from './accounts';

export interface ParsedPost { platform: CuratedPlatform; externalId: string; url: string; handle: string | null }

export function parsePostUrl(raw: string): ParsedPost | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.replace(/^(www|m|mobile|vm)\./, '');
  const path = u.pathname.replace(/\/+$/, '');
  let m: RegExpExecArray | null;
  if ((host === 'x.com' || host === 'twitter.com') && (m = /^\/(\w{1,15})\/status\/(\d+)$/.exec(path)))
    return { platform: 'x', externalId: m[2], url: `https://x.com/${m[1]}/status/${m[2]}`, handle: m[1] };
  if (host === 'instagram.com' && (m = /^(?:\/[\w.]+)?\/(p|reel|tv)\/([\w-]+)$/.exec(path)))
    return { platform: 'instagram', externalId: m[2], url: `https://www.instagram.com/${m[1]}/${m[2]}/`, handle: null };
  if (host === 'tiktok.com' && (m = /^\/@([\w.]+)\/video\/(\d+)$/.exec(path)))
    return { platform: 'tiktok', externalId: m[2], url: `https://www.tiktok.com/@${m[1]}/video/${m[2]}`, handle: m[1] };
  if (host === 'facebook.com' && /^\/([\w.-]+\/(posts|videos)\/[\w.-]+|permalink\.php|photo|reel\/\d+|watch|share\/[pvr]\/\w+)/.test(path + (u.search ? '?' : ''))) {
    const clean = `https://www.facebook.com${path}${['story_fbid', 'id', 'v', 'fbid'].some((k) => u.searchParams.has(k))
      ? `?${new URLSearchParams([...u.searchParams].filter(([k]) => ['story_fbid', 'id', 'v', 'fbid'].includes(k)))}` : ''}`;
    return { platform: 'facebook', externalId: clean, url: clean, handle: null };
  }
  const yt = host === 'youtu.be' ? /^\/([\w-]{11})$/.exec(path)?.[1]
    : host === 'youtube.com' ? (/^\/shorts\/([\w-]{11})$/.exec(path)?.[1] ?? (path === '/watch' ? u.searchParams.get('v') : null)) : null;
  if (yt && /^[\w-]{11}$/.test(yt)) return { platform: 'youtube', externalId: `post:${yt}`, url: `https://www.youtube.com/shorts/${yt}`, handle: null };
  return null;
}
