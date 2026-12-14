/** Turns stored stories into the tiles shown on the Home and News pages. */
import type { NewsTile } from '@/components/NewsGrid';
import { fmtDateTime, fmtRelative } from '../format';
import type { Lang, T } from '../i18n';
import type { NewsItem } from './query';
import type { Trend } from './trending';

const LABEL_KEY: Record<string, string> = {
  news: 'news.catNews', result: 'news.catResults', transfer_ranking: 'news.catRankings', opinion: 'news.catOpinion',
};

export function toTile(n: NewsItem, t: T, lang: Lang): NewsTile {
  return {
    id: n.id, title: n.title, summary: n.summary, image: n.image, url: n.url, source: n.source, language: n.language,
    category: n.category, categoryLabel: t(LABEL_KEY[n.category]),
    region: n.region, regionLabel: t(`region.${n.region}`),
    ago: fmtRelative(n.publishedAt, lang),
    published: n.publishedAt ? fmtDateTime(n.publishedAt, lang)! : t('src.publishedUnknown'),
    readLabel: t('news.readFull', { source: n.source }),
    shareUrl: `https://wa.me/?text=${encodeURIComponent(`${n.title} ${n.url}`)}`,
  };
}

export function toTrendTiles(trends: Trend<NewsItem>[], t: T, lang: Lang): NewsTile[] {
  return trends.map((g, i) => {
    const reports = [g.lead, ...g.others];
    // Headline the group with a report that has a picture.
    const lead = reports.find((r) => r.image) ?? g.lead;
    return {
      ...toTile(lead, t, lang),
      badge: `#${i + 1} · ${t('news.reports', { n: reports.length })}`,
      related: reports.filter((r) => r !== lead).map((r) => toTile(r, t, lang)),
    };
  });
}

export const popupLabels = (t: T, lang: Lang) => ({
  close: t('ui.close'), noSummary: t('news.noSummary'), related: t('news.related'), share: t('reg.share'),
  originalLanguage: lang === 'en' ? null : t('src.originalLanguage'),
});
