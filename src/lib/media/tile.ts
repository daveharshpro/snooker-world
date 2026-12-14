/** Turns stored videos and posts into what the Videos and Social pages draw. */
import type { SocialCard } from '@/components/SocialFeed';
import type { VideoTile } from '@/components/VideoGrid';
import { fmtDateTime, fmtRelative } from '../format';
import { langInfo, type Lang, type T } from '../i18n';
import { CURATED_PLATFORMS } from './accounts';
import type { MediaItem } from './query';

/* eslint-disable @typescript-eslint/no-explicit-any */

const duration = (s: number | null | undefined) => {
  if (!s) return null;
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(sec)}` : `${m}:${p(sec)}`;
};

export const PLATFORM_LABEL: Record<string, string> = {
  bluesky: 'Bluesky', ...Object.fromEntries(Object.entries(CURATED_PLATFORMS).map(([k, v]) => [k, v.name])),
};

export function toVideoTile(m: MediaItem, t: T, lang: Lang): VideoTile {
  const e = m.embed as any;
  const compact = (n: number) => new Intl.NumberFormat(langInfo(lang).intl, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  const live = e.live === 'live' || e.live === 'upcoming' ? e.live : 'none';
  const stat = live === 'live' && e.watching ? t('videos.watching', { n: compact(e.watching) })
    : live === 'upcoming' && e.startsAt ? t('videos.starts', { time: fmtDateTime(e.startsAt, lang)! })
    : typeof e.views === 'number' ? t('videos.views', { n: compact(e.views) }) : null;
  const category = String(e.category ?? 'other');
  return {
    id: m.id, videoId: String(e.videoId), title: m.title, summary: m.summary, image: m.image, url: m.url,
    channel: String(e.channel || m.source), category,
    categoryLabel: category === 'other' ? t('nav.videos') : t(`videos.${category}`),
    duration: duration(e.seconds), live, stat,
    ago: fmtRelative(m.publishedAt, lang),
    published: m.publishedAt ? fmtDateTime(m.publishedAt, lang)! : t('src.publishedUnknown'),
    language: m.language === 'other' ? 'und' : m.language, vertical: category === 'shorts',
    shareUrl: `https://wa.me/?text=${encodeURIComponent(`${m.title} ${m.url}`)}`,
  };
}

export function toSocialCard(m: MediaItem, t: T, lang: Lang): SocialCard {
  const e = m.embed as any;
  const base = {
    id: m.id, platform: m.platform, platformLabel: PLATFORM_LABEL[m.platform] ?? m.platform, url: m.url,
    ago: fmtRelative(m.publishedAt, lang), published: m.publishedAt ? fmtDateTime(m.publishedAt, lang)! : t('src.publishedUnknown'),
    language: m.language === 'other' ? 'und' : m.language,
    groupLabel: t(`social.${e.group === 'coaching' ? 'media' : ['players', 'official', 'media'].includes(e.group) ? e.group : 'media'}`),
  };
  if (m.type === 'video') return { ...base, kind: 'clip', video: toVideoTile(m, t, lang) };
  if (e.curated) return { ...base, kind: 'embed', caption: m.title };
  return {
    ...base, kind: 'post', author: e.author, text: e.text, images: e.images ?? [], link: e.link ?? null, videoThumb: e.videoThumb ?? null,
    counts: { likes: e.likes ?? 0, reposts: e.reposts ?? 0, replies: e.replies ?? 0 },
  };
}

export const mediaLabels = (t: T) => ({
  close: t('ui.close'), liveNow: t('videos.liveNow'), upcoming: t('videos.upcoming'), upNext: t('videos.upNext'),
  watchOn: t('videos.watchOn'), share: t('reg.share'), play: t('videos.play'), viewOn: t('social.viewOn'),
});
