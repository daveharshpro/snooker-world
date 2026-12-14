/**
 * YouTube Data API v3 (free key, 10,000 units a day). YouTube's robots.txt forbids
 * reading its channel feeds automatically, so this official API is the only route.
 *
 * Cost per import: 1 unit per channel + 1 per 50 new videos; the live search
 * (100 units) runs at most every LIVE_SEARCH_MINUTES. About 6,000 units a day.
 */
import { politeFetch } from '../../../workers/fetcher';
import { isoSeconds, type LiveState } from './classify';

const API = 'https://www.googleapis.com/youtube/v3';
export const youtubeKey = () => process.env.YOUTUBE_API_KEY?.trim() || null;

export interface YtVideo {
  id: string; title: string; description: string; channelId: string; channelTitle: string;
  publishedAt: Date | null; thumbnail: string | null; seconds: number | null; live: LiveState;
  liveSince: string | null; startsAt: string | null; views: number | null; watching: number | null; language: string | null;
}

async function call<T>(path: string, params: Record<string, string>, sourceId: string | null): Promise<T | null> {
  const key = youtubeKey();
  if (!key) return null;
  const res = await politeFetch(`${API}/${path}?${new URLSearchParams({ ...params, key })}`, sourceId, 2);
  if (!res.ok) return null;
  try { return JSON.parse(res.text) as T; } catch { return null; }
}

type Thumbs = Record<string, { url: string; width?: number }>;
const bestThumb = (t: Thumbs | undefined) => (t && (t.maxres ?? t.standard ?? t.high ?? t.medium ?? t.default)?.url) || null;

/** The newest uploads of a channel (its "UU…" uploads playlist). */
export async function latestUploads(channelId: string, sourceId: string, max = 25): Promise<string[] | null> {
  const r = await call<{ items?: { contentDetails?: { videoId?: string } }[] }>('playlistItems',
    { part: 'contentDetails', playlistId: `UU${channelId.slice(2)}`, maxResults: String(max) }, sourceId);
  return r ? (r.items ?? []).map((i) => i.contentDetails?.videoId).filter((x): x is string => !!x) : null;
}

/** Live streams about snooker on any channel. */
export async function liveSearch(sourceId: string): Promise<string[] | null> {
  const r = await call<{ items?: { id?: { videoId?: string } }[] }>('search',
    { part: 'id', eventType: 'live', type: 'video', q: 'snooker', maxResults: '25', safeSearch: 'strict' }, sourceId);
  return r ? (r.items ?? []).map((i) => i.id?.videoId).filter((x): x is string => !!x) : null;
}

interface ApiVideo {
  id: string;
  snippet?: { title?: string; description?: string; channelId?: string; channelTitle?: string; publishedAt?: string; thumbnails?: Thumbs;
    liveBroadcastContent?: string; defaultAudioLanguage?: string; defaultLanguage?: string };
  contentDetails?: { duration?: string };
  liveStreamingDetails?: { actualStartTime?: string; actualEndTime?: string; scheduledStartTime?: string; concurrentViewers?: string };
  statistics?: { viewCount?: string };
  status?: { embeddable?: boolean; privacyStatus?: string };
}

/** Full details, 50 videos per unit. Videos that can't be embedded are dropped. */
export async function videoDetails(ids: string[]): Promise<YtVideo[]> {
  const out: YtVideo[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const r = await call<{ items?: ApiVideo[] }>('videos',
      { part: 'snippet,contentDetails,liveStreamingDetails,statistics,status', id: ids.slice(i, i + 50).join(','), maxResults: '50' }, null);
    for (const v of r?.items ?? []) {
      const s = v.snippet ?? {};
      if (v.status?.embeddable === false || (v.status?.privacyStatus && v.status.privacyStatus !== 'public')) continue;
      const live = s.liveBroadcastContent === 'live' ? 'live' : s.liveBroadcastContent === 'upcoming' ? 'upcoming' : 'none';
      out.push({
        id: v.id, title: s.title ?? '', description: s.description ?? '', channelId: s.channelId ?? '', channelTitle: s.channelTitle ?? '',
        publishedAt: s.publishedAt ? new Date(s.publishedAt) : null, thumbnail: bestThumb(s.thumbnails),
        seconds: isoSeconds(v.contentDetails?.duration), live,
        liveSince: v.liveStreamingDetails?.actualStartTime ?? null, startsAt: v.liveStreamingDetails?.scheduledStartTime ?? null,
        views: v.statistics?.viewCount ? Number(v.statistics.viewCount) : null,
        watching: v.liveStreamingDetails?.concurrentViewers ? Number(v.liveStreamingDetails.concurrentViewers) : null,
        language: (s.defaultAudioLanguage ?? s.defaultLanguage ?? '').slice(0, 2) || null,
      });
    }
  }
  return out;
}
