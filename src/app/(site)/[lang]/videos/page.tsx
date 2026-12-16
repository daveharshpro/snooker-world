import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { LiveNews } from '@/components/LiveNews';
import { VideoGrid } from '@/components/VideoGrid';
import { DEFAULT_LANG, getT, isLang, LANG_CODES, type Lang } from '@/lib/i18n';
import { mediaIsStale, refreshMedia } from '@/lib/media/ingest';
import { isVideoCategory, listVideos, trendingVideos } from '@/lib/media/query';
import { mediaLabels, toVideoTile } from '@/lib/media/tile';
import { isOrg, ORGS } from '@/lib/news/orgs';

export const dynamic = 'force-dynamic';

const PAGE = 24;
const PER_SECTION = 4;
const LATEST = 8;
const TRENDING = 4;
const TABS = ['all', 'live', 'highlights', 'full', 'interviews', 'coaching', 'shorts', 'india'] as const;
type Tab = (typeof TABS)[number];
/** The sections of the "All" tab, in order. */
const SECTIONS = ['highlights', 'full', 'interviews', 'shorts', 'coaching', 'live'] as const;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getT(lang);
  return {
    title: t('nav.videos'), description: t('videos.intro'),
    alternates: { canonical: `/${lang}/videos`, languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}/videos`]), ['x-default', `/${DEFAULT_LANG}/videos`]]) },
  };
}

export default async function VideosPage({ params, searchParams }: {
  params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const sp = await searchParams;
  const tab: Tab = TABS.find((x) => x === sp.tab) ?? 'all';
  const show = Math.min(240, Math.max(PAGE, Number(sp.show) || PAGE));
  const chosen = typeof sp.org === 'string' ? sp.org : (await cookies()).get('org')?.value;
  const org = isOrg(chosen) ? chosen : undefined;

  if (await mediaIsStale()) {
    // Very first visit: wait, so the page isn't empty. Afterwards refresh in the background.
    if ((await listVideos({ limit: 1 })).total === 0) await refreshMedia(); else after(refreshMedia);
  }

  const labels = mediaLabels(t);
  const tile = (m: Parameters<typeof toVideoTile>[0]) => toVideoTile(m, t, lang);
  const firstPage = show === PAGE && tab !== 'live';
  const overview = tab === 'all' && firstPage;
  const filter = { org, limit: show, ...(tab === 'india' ? { region: 'india' as const } : isVideoCategory(tab) ? { category: tab } : {}) };
  const [result, live, sections, hot] = await Promise.all([
    listVideos(filter),
    overview ? listVideos({ org, liveNow: true, limit: 8 }) : null,
    overview ? Promise.all(SECTIONS.map(async (name) => ({ name, ...(await listVideos({ org, category: name, limit: (name === 'shorts' ? 6 : PER_SECTION) + LATEST + TRENDING })) }))) : [],
    firstPage ? trendingVideos({ ...filter, limit: TRENDING + LATEST }) : null,
  ]);
  // Every tab's first page: (live streams on "All"), the newest, what's trending, then the rest.
  const latest = firstPage ? result.items.filter((m) => m.embed?.live !== 'live').slice(0, LATEST) : [];
  const shown = new Set(latest.map((m) => m.id));
  // Quiet categories (e.g. coaching): look back 90 days instead of 14.
  const hotItems = firstPage && (hot?.items.length ?? 0) < TRENDING + LATEST ? (await trendingVideos({ ...filter, limit: TRENDING + LATEST }, 90)).items : hot?.items ?? [];
  const trend = hotItems.filter((m) => !shown.has(m.id)).slice(0, TRENDING);
  for (const m of trend) shown.add(m.id);
  const rest = firstPage && !overview ? result.items.filter((m) => !shown.has(m.id)) : [];
  for (const s of sections) s.items = s.items.filter((m) => !shown.has(m.id)).slice(0, s.name === 'shorts' ? 6 : PER_SECTION);
  const version = `${result.total}:${result.items[0]?.id ?? ''}:${live?.total ?? 0}`;

  const tabLabel = (x: Tab) => (x === 'all' ? t('reg.all') : x === 'india' ? t('region.india') : t(`videos.${x}`));
  const href = (to: Tab, more?: number) => {
    const q = new URLSearchParams({ ...(to === 'all' ? {} : { tab: to }), ...(more ? { show: String(more) } : {}) }).toString();
    return `/${lang}/videos${q ? `?${q}` : ''}`;
  };

  return (
    <>
      <h1 className="page-title">{t('nav.videos')}</h1>
      <p className="lede">{t('videos.intro')}</p>
      <LiveNews endpoint="/api/videos" org={org} version={version} label={t('videos.auto')} />

      {org && (
        <div className="org-banner">
          <img src={ORGS[org].logo} alt="" width={ORGS[org].width} height={ORGS[org].height} />
          <p><b>{t('ui.showingOrg', { org: ORGS[org].code })}</b><span lang="en">{ORGS[org].name}</span></p>
          <a className="btn btn-ghost" href={`/${lang}/videos?org=all`}>{t('ui.showAll')}</a>
        </div>
      )}

      <nav className="news-tabs" aria-label={t('videos.categories')}>
        {TABS.map((x) => (
          <Link key={x} href={href(x)} aria-current={x === tab ? 'page' : undefined} data-tab={x}>
            <span className="ball" aria-hidden="true" />{tabLabel(x)}
          </Link>
        ))}
      </nav>

      {firstPage && result.total > 0 ? (
        <>
          {live && live.total > 0 && (
            <section className="news-section live-section" aria-labelledby="sec-livenow">
              <div className="news-section-head">
                <h2 id="sec-livenow"><span className="live-dot" aria-hidden="true" /> {t('videos.liveNow')}</h2>
                <Link href={href('live')}>{t('news.seeAll')} →</Link>
              </div>
              <VideoGrid items={live.items.map(tile)} labels={labels} />
            </section>
          )}
          {latest.length > 0 && (
            <section className="news-section" aria-labelledby="sec-latest">
              <h2 id="sec-latest">{t('news.latest')}</h2>
              <VideoGrid key={`${org}-${tab}-latest`} items={latest.map(tile)} labels={labels} variant={tab === 'shorts' ? 'shorts' : 'grid'} />
            </section>
          )}
          {trend.length > 0 && (
            <section className="news-section" aria-labelledby="sec-trending">
              <h2 id="sec-trending">🔥 {t('news.trending')}</h2>
              <VideoGrid key={`${org}-${tab}-trending`} items={trend.map(tile)} labels={labels} variant={tab === 'shorts' ? 'shorts' : 'grid'} />
            </section>
          )}
          {rest.length > 0 && (
            <section className="news-section" aria-labelledby="sec-earlier">
              <h2 id="sec-earlier">{t('news.earlier')}</h2>
              <VideoGrid key={`${org}-${tab}-earlier`} items={rest.map(tile)} labels={labels} variant={tab === 'shorts' ? 'shorts' : 'grid'} />
            </section>
          )}
          {!overview && result.total > show && (
            <p className="news-more"><Link className="btn btn-primary" scroll={false} href={href(tab, show + PAGE)}>{t('videos.more')}</Link></p>
          )}
          {sections.filter((s) => s.items.length > 0).map((s) => (
            <section key={s.name} className="news-section" aria-labelledby={`sec-${s.name}`}>
              <div className="news-section-head">
                <h2 id={`sec-${s.name}`}>{tabLabel(s.name)}</h2>
                <Link href={href(s.name)}>{t('news.seeAll')} →</Link>
              </div>
              <VideoGrid key={`${org}-${s.name}`} items={s.items.map(tile)} labels={labels} variant={s.name === 'shorts' ? 'shorts' : 'grid'} />
            </section>
          ))}
        </>
      ) : result.total === 0 ? (
        <p className="empty">{tab === 'live' ? t('videos.noLive') : t('videos.empty')}</p>
      ) : (
        <>
          <VideoGrid key={`${org}-${tab}`} items={result.items.map(tile)} labels={labels} variant={tab === 'shorts' ? 'shorts' : 'grid'} />
          {result.total > show && show < 240 && (
            <p className="news-more"><Link className="btn btn-primary" scroll={false} href={href(tab, show + PAGE)}>{t('videos.more')}</Link></p>
          )}
        </>
      )}

      <p className="news-credit">{t('videos.credit')} · <Link href={`/${lang}/sources`}>{t('nav.sources')}</Link></p>
    </>
  );
}
