import type { MatchLabels } from '@/components/LiveMatchCard';
import { langInfo, type Lang } from '../i18n';

type T = (key: string, vars?: Record<string, string | number>) => string;

export function matchLabels(t: T): MatchLabels {
  return {
    live: t('live.st.live'), onBreak: t('live.st.onBreak'), finished: t('live.st.finished'), walkover: t('live.st.walkover'),
    scheduled: t('live.st.scheduled'), estimated: t('live.estimated'),
    bestOf: (n) => t('live.bestOf', { n }), table: (n) => t('live.table', { n }),
    frames: t('live.frames'), frame: (n) => String(n), breaks: t('live.breaks'), tbd: t('live.tbd'),
    details: t('live.details'), watch: t('live.watch'), won: t('live.st.finished'),
  };
}

/** Match times in India time, short: "14 Dec, 1:00 pm IST". */
export function matchTime(lang: Lang) {
  const f = new Intl.DateTimeFormat(langInfo(lang).intl, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  return (d: Date) => `${f.format(new Date(d))} IST`;
}

/** The India-time calendar day of a moment, YYYY-MM-DD. */
export const istDay = (d: Date | string) => new Date(new Date(d).getTime() + 330 * 60_000).toISOString().slice(0, 10);
