import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { DEFAULT_LANG, getT, isLang, LANG_CODES, type Lang } from '@/lib/i18n';
import { listRegistration } from '@/lib/registration';
import { RegistrationCard } from '@/components/RegistrationCard';
import { NewsGrid } from '@/components/NewsGrid';
import { newsIsStale, refreshNews } from '@/lib/news/ingest';
import { isOrg } from '@/lib/news/orgs';
import { listNews } from '@/lib/news/query';
import { popupLabels, toTile, toTrendTiles } from '@/lib/news/tile';
import { trending } from '@/lib/news/trending';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getT(lang);
  return {
    title: { absolute: `${t('site.name')}: ${t('site.tagline')}` },
    alternates: { canonical: `/${lang}`, languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}`]), ['x-default', `/${DEFAULT_LANG}`]]) },
  };
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const chosen = (await cookies()).get('org')?.value;
  const org = isOrg(chosen) ? chosen : undefined;
  const [closing, week] = await Promise.all([
    listRegistration(lang, { status: 'closing_soon', limit: 4, org }),
    listNews({ org, days: 7, limit: 300 }),
  ]);
  if (await newsIsStale()) after(refreshNews);
  // Trending stories; the latest ones when nothing is being widely reported.
  let news = toTrendTiles(trending(week.items, Date.now(), 4), t, lang);
  if (news.length < 4) news = (await listNews({ org, limit: 4 })).items.map((n) => toTile(n, t, lang));
  const siteUrl = process.env.SITE_URL ?? 'http://localhost:3000';
  return (
    <>
      <section className="hero">
        <h1>{t('site.name')}</h1>
        <p className="lede">{t('site.tagline')}</p>
        <div className="actions">
          <Link className="btn btn-primary" href={`/${lang}/registration`}>{t('nav.registration')}</Link>
          <Link className="btn btn-ghost" href={`/${lang}/news`}>{t('nav.news')}</Link>
        </div>
      </section>

      {news.length > 0 && (
        <section className="news-section" aria-labelledby="trend-h">
          <div className="news-section-head">
            <h2 id="trend-h">🔥 {t('news.trending')}</h2>
            <Link href={`/${lang}/news`}>{t('news.seeAll')} →</Link>
          </div>
          <NewsGrid key={org ?? 'all'} items={news} featureFirst labels={popupLabels(t, lang)} />
        </section>
      )}

      <section className="news-section" aria-labelledby="closing-h">
        <div className="news-section-head">
          <h2 id="closing-h">{t('home.closingSoon')}</h2>
          <Link href={`/${lang}/registration`}>{t('home.seeAll')} →</Link>
        </div>
        {closing.length === 0 ? <p className="empty">{t('home.closingSoonEmpty')}</p> : (
          <div className="cards">
            {closing.map((e) => <RegistrationCard key={e.id} e={e} t={t} lang={lang} siteUrl={siteUrl} headingLevel={3} />)}
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="next-h">
        <h2 id="next-h">{t('soon.title')}</h2>
        <p style={{ margin: 0 }}>{t('home.comingNext')}</p>
      </section>
    </>
  );
}
