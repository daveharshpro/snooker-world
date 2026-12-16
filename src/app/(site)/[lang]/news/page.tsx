import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { LiveNews } from '@/components/LiveNews';
import { NewsGrid } from '@/components/NewsGrid';
import { DEFAULT_LANG, getT, isLang, LANG_CODES, type Lang } from '@/lib/i18n';
import { newsIsStale, refreshNews } from '@/lib/news/ingest';
import { isOrg, ORGS } from '@/lib/news/orgs';
import { isCategory, isWhen, listNews, newsYears, PERIODS, type NewsFilter, type NewsItem } from '@/lib/news/query';
import { popupLabels, toTile, toTrendTiles } from '@/lib/news/tile';
import { trending } from '@/lib/news/trending';

export const dynamic = 'force-dynamic';

const PAGE = 24;
const PER_SECTION = 3;
const LATEST = 6;
const TRENDING_DAYS = 7;
/** The sections of the "All" tab, in order. */
const SECTIONS = ['india', 'results', 'rankings', 'opinion', 'news'] as const;
const TABS = ['all', 'india', 'global', 'results', 'rankings', 'opinion', 'news'] as const;
type Tab = (typeof TABS)[number];
function filterFor(tab: Tab): NewsFilter {
  if (tab === 'india' || tab === 'global') return { region: tab };
  return isCategory(tab) ? { category: tab } : {};
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getT(lang);
  return {
    title: t('nav.news'),
    description: t('news.intro'),
    alternates: { canonical: `/${lang}/news`, languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}/news`]), ['x-default', `/${DEFAULT_LANG}/news`]]) },
  };
}

export default async function NewsPage({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const sp = await searchParams;
  const tab: Tab = TABS.find((x) => x === sp.tab) ?? 'all';
  const show = Math.min(240, Math.max(PAGE, Number(sp.show) || PAGE));
  // The flag in the address wins; otherwise the one chosen earlier.
  const chosen = typeof sp.org === 'string' ? sp.org : (await cookies()).get('org')?.value;
  const org = isOrg(chosen) ? chosen : undefined;
  const when = isWhen(sp.when) ? sp.when : undefined;
  const filter: NewsFilter = { ...filterFor(tab), org, when, limit: show };

  const stale = await newsIsStale();
  let result = await listNews(filter);
  if (stale) {
    // Very first visit: wait, so the page isn't empty. Afterwards refresh in the background.
    if (result.total === 0 && (await listNews({ limit: 1 })).total === 0) {
      await refreshNews();
      result = await listNews(filter);
    } else {
      after(refreshNews);
    }
  }

  const siteTile = (n: NewsItem) => toTile(n, t, lang);

  // The "All" tab: the newest stories first, then what's trending, then a few from each category.
  // Choosing a date shows every story from it instead (newest first).
  // Every tab's first page: Latest, then Trending (within the tab), then the rest.
  const firstPage = !when && show === PAGE;
  const overview = tab === 'all' && firstPage;
  const latest = firstPage ? result.items.slice(0, LATEST) : [];
  // Quiet tabs: look back a month for stories covered by several outlets.
  const trendsIn = async (days: number) => trending((await listNews({ ...filterFor(tab), org, days, limit: 300 })).items, Date.now(), 4);
  let trends = firstPage ? await trendsIn(TRENDING_DAYS) : [];
  if (firstPage && trends.length < 2) trends = await trendsIn(30);
  const trendTiles = toTrendTiles(trends, t, lang);
  // Stories already shown higher up aren't repeated in the categories.
  const used = new Set([...latest.map((r) => r.id), ...trends.flatMap((g) => [g.lead, ...g.others].map((r) => r.id))]);
  const sections = overview
    ? (await Promise.all(SECTIONS.map(async (name) => {
        const { items } = await listNews({ ...filterFor(name), org, limit: PER_SECTION + used.size });
        return { name, tiles: items.filter((n) => !used.has(n.id)).slice(0, PER_SECTION).map(siteTile) };
      }))).filter((s) => s.tiles.length > 0)
    : [];
  const rest = firstPage && !overview ? result.items.filter((r) => !used.has(r.id)) : [];

  const newest = await listNews({ org, limit: 1 });
  const version = `${newest.total}:${newest.items[0]?.id ?? ''}`;
  const labels = popupLabels(t, lang);

  const tabLabel: Record<Tab, string> = {
    all: t('reg.all'), india: t('region.india'), global: t('region.global'), results: t('news.catResults'),
    rankings: t('news.catRankings'), opinion: t('news.catOpinion'), news: t('news.catNews'),
  };
  /** Category and date are kept in the address, so choosing one doesn't lose the other. */
  const href = (to: Tab, date = when, more?: number) => {
    const query = new URLSearchParams({
      ...(to === 'all' ? {} : { tab: to }), ...(date ? { when: date } : {}), ...(more ? { show: String(more) } : {}),
    }).toString();
    return `/${lang}/news${query ? `?${query}` : ''}`;
  };
  const years = await newsYears(org);
  const periodLabel = { today: t('news.today'), week: t('news.lastWeek'), month: t('news.lastMonth') };
  const dateOption = (value: string | undefined, label: string) => (
    <Link key={value ?? 'any'} href={href(tab, value ?? '')} scroll={false} aria-current={value === when ? 'true' : undefined}>{label}</Link>
  );

  return (
    <>
      <h1 className="page-title">{t('nav.news')}</h1>
      <p className="lede">{t('news.intro')}</p>
      <LiveNews org={org} version={version} label={t('news.live')} />

      {org && (
        <div className="org-banner">
          <img src={ORGS[org].logo} alt="" width={ORGS[org].width} height={ORGS[org].height} />
          <p><b>{t('news.showingOrg', { org: ORGS[org].code })}</b><span lang="en">{ORGS[org].name}</span></p>
          <a className="btn btn-ghost" href={`/${lang}/news?org=all`}>{t('news.allNews')}</a>
        </div>
      )}

      <nav className="news-tabs" aria-label={t('news.categories')}>
        {TABS.map((x) => (
          <Link key={x} href={href(x)} aria-current={x === tab ? 'page' : undefined} data-tab={x}>
            <span className="ball" aria-hidden="true" />{tabLabel[x]}
          </Link>
        ))}
      </nav>

      <nav className="news-when" aria-label={t('news.when')}>
        <div className="seg">
          {dateOption(undefined, t('news.anyTime'))}
          {PERIODS.map((x) => dateOption(x, periodLabel[x]))}
        </div>
        {years.length > 0 && <div className="seg">{years.map((y) => dateOption(y, y))}</div>}
      </nav>
      {when && result.total > 0 && <p className="news-count" role="status">{t('news.count', { n: result.total })}</p>}

      {result.total === 0 ? (
        <p className="empty">{t(when ? 'news.emptyPeriod' : 'news.empty')}</p>
      ) : firstPage ? (
        <>
          <section className="news-section" aria-labelledby="sec-latest">
            <h2 id="sec-latest"><span className="live-dot" aria-hidden="true" /> {t('news.latest')}</h2>
            <NewsGrid key={`${org}-latest`} items={latest.map(siteTile)} featureFirst labels={labels} />
          </section>
          {trendTiles.length > 0 && (
            <section className="news-section" aria-labelledby="sec-trending">
              <h2 id="sec-trending">🔥 {t('news.trending')}</h2>
              <NewsGrid key={`${org}-trending`} items={trendTiles} featureFirst labels={labels} />
            </section>
          )}
          {sections.map((s) => (
            <section key={s.name} className="news-section" aria-labelledby={`sec-${s.name}`}>
              <div className="news-section-head">
                <h2 id={`sec-${s.name}`}>{tabLabel[s.name]}</h2>
                <Link href={href(s.name)}>{t('news.seeAll')} →</Link>
              </div>
              <NewsGrid key={`${org}-${s.name}`} items={s.tiles} featureFirst={false} labels={labels} />
            </section>
          ))}
          {rest.length > 0 && (
            <section className="news-section" aria-labelledby="sec-earlier">
              <h2 id="sec-earlier">{t('news.earlier')}</h2>
              <NewsGrid key={`${org}-${tab}-earlier`} items={rest.map(siteTile)} featureFirst={false} labels={labels} />
            </section>
          )}
          {!overview && result.total > show && (
            <p className="news-more"><Link className="btn btn-primary" scroll={false} href={href(tab, when, show + PAGE)}>{t('news.more')}</Link></p>
          )}
        </>
      ) : (
        <>
          <NewsGrid key={`${org}-${tab}-${when}`} items={result.items.map(siteTile)} featureFirst={result.items.length > 3} labels={labels} />
          {result.total > show && show < 240 && (
            <p className="news-more">
              <Link className="btn btn-primary" scroll={false}
                    href={href(tab, when, show + PAGE)}>
                {t('news.more')}
              </Link>
            </p>
          )}
        </>
      )}

      <p className="news-credit">
        {t('news.credit')} <a href="https://www.gdeltproject.org" target="_blank" rel="noopener noreferrer" className="external">GDELT Project</a>
        {' · '}<Link href={`/${lang}/sources`}>{t('nav.sources')}</Link>
      </p>
    </>
  );
}
