import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { LiveNews } from '@/components/LiveNews';
import { SocialFeed } from '@/components/SocialFeed';
import { DEFAULT_LANG, getT, isLang, LANG_CODES, type Lang } from '@/lib/i18n';
import { mediaIsStale, refreshMedia } from '@/lib/media/ingest';
import { isSocialGroup, isSocialPlatform, listSocial, socialPlatforms, SOCIAL_PLATFORMS, trendingSocial } from '@/lib/media/query';
import { mediaLabels, PLATFORM_LABEL, toSocialCard } from '@/lib/media/tile';
import { isOrg, ORGS } from '@/lib/news/orgs';

export const dynamic = 'force-dynamic';

const PAGE = 30;
const LATEST = 6;
const TRENDING = 6;
const TABS = ['all', 'players', 'official', 'media', 'clips'] as const;
type Tab = (typeof TABS)[number];

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getT(lang);
  return {
    title: t('nav.social'), description: t('social.intro'),
    alternates: { canonical: `/${lang}/social`, languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}/social`]), ['x-default', `/${DEFAULT_LANG}/social`]]) },
  };
}

export default async function SocialPage({ params, searchParams }: {
  params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const sp = await searchParams;
  const tab: Tab = TABS.find((x) => x === sp.tab) ?? 'all';
  const platform = isSocialPlatform(sp.platform) ? sp.platform : undefined;
  const show = Math.min(300, Math.max(PAGE, Number(sp.show) || PAGE));
  const chosen = typeof sp.org === 'string' ? sp.org : (await cookies()).get('org')?.value;
  const org = isOrg(chosen) ? chosen : undefined;

  if (await mediaIsStale()) {
    if ((await listSocial({ limit: 1 })).total === 0) await refreshMedia(); else after(refreshMedia);
  }

  const firstPage = show === PAGE;
  const filter = { org, platform, group: isSocialGroup(tab) ? tab : undefined };
  const [result, platforms, hot] = await Promise.all([
    listSocial({ ...filter, limit: show }),
    socialPlatforms(),
    firstPage ? trendingSocial({ ...filter, limit: TRENDING + LATEST }) : null,
  ]);
  // First page: the newest posts, then what's trending, then the rest.
  const latest = firstPage ? result.items.slice(0, LATEST) : [];
  const shown = new Set(latest.map((m) => m.id));
  const hotItems = firstPage && (hot?.items.length ?? 0) < TRENDING + LATEST ? (await trendingSocial({ ...filter, limit: TRENDING + LATEST }, 30)).items : hot?.items ?? [];
  const trend = hotItems.filter((m) => !shown.has(m.id)).slice(0, TRENDING);
  for (const m of trend) shown.add(m.id);
  const rest = firstPage ? result.items.filter((m) => !shown.has(m.id)) : result.items;
  const card = (m: (typeof result.items)[number]) => toSocialCard(m, t, lang);
  const version = `${result.total}:${result.items[0]?.id ?? ''}`;

  const href = (to: Tab, p = platform, more?: number) => {
    const q = new URLSearchParams({ ...(to === 'all' ? {} : { tab: to }), ...(p ? { platform: p } : {}), ...(more ? { show: String(more) } : {}) }).toString();
    return `/${lang}/social${q ? `?${q}` : ''}`;
  };
  const tabLabel = (x: Tab) => (x === 'all' ? t('reg.all') : t(`social.${x}`));

  return (
    <>
      <h1 className="page-title">{t('nav.social')}</h1>
      <p className="lede">{t('social.intro')}</p>
      <LiveNews endpoint="/api/social" org={org} version={version} label={t('social.auto')} />

      {org && (
        <div className="org-banner">
          <img src={ORGS[org].logo} alt="" width={ORGS[org].width} height={ORGS[org].height} />
          <p><b>{t('ui.showingOrg', { org: ORGS[org].code })}</b><span lang="en">{ORGS[org].name}</span></p>
          <a className="btn btn-ghost" href={`/${lang}/social?org=all`}>{t('ui.showAll')}</a>
        </div>
      )}

      <nav className="news-tabs" aria-label={t('social.categories')}>
        {TABS.map((x) => (
          <Link key={x} href={href(x)} aria-current={x === tab ? 'page' : undefined} data-tab={x}>
            <span className="ball" aria-hidden="true" />{tabLabel(x)}
          </Link>
        ))}
      </nav>
      {platforms.length > 1 && (
        <nav className="news-when" aria-label={t('social.platforms')}>
          <div className="seg">
            <Link href={href(tab, undefined)} scroll={false} aria-current={!platform ? 'true' : undefined}>{t('social.allPlatforms')}</Link>
            {SOCIAL_PLATFORMS.filter((p) => platforms.includes(p)).map((p) => (
              <Link key={p} href={href(tab, p)} scroll={false} aria-current={p === platform ? 'true' : undefined}>{PLATFORM_LABEL[p]}</Link>
            ))}
          </div>
        </nav>
      )}

      {result.total === 0 ? <p className="empty">{t('social.empty')}</p> : (
        <>
          {latest.length > 0 && (
            <section className="news-section" aria-labelledby="sec-latest">
              <h2 id="sec-latest"><span className="live-dot" aria-hidden="true" /> {t('news.latest')}</h2>
              <SocialFeed key={`${org}-${tab}-${platform}-latest`} cards={latest.map(card)} labels={mediaLabels(t)} />
            </section>
          )}
          {trend.length > 0 && (
            <section className="news-section" aria-labelledby="sec-trending">
              <h2 id="sec-trending">🔥 {t('news.trending')}</h2>
              <SocialFeed key={`${org}-${tab}-${platform}-trending`} cards={trend.map(card)} labels={mediaLabels(t)} />
            </section>
          )}
          {rest.length > 0 && (
            <section className="news-section" aria-labelledby="sec-earlier">
              {firstPage && <h2 id="sec-earlier">{t('news.earlier')}</h2>}
              <SocialFeed key={`${org}-${tab}-${platform}-rest`} cards={rest.map(card)} labels={mediaLabels(t)} />
            </section>
          )}
          {result.total > show && show < 300 && (
            <p className="news-more"><Link className="btn btn-primary" scroll={false} href={href(tab, platform, show + PAGE)}>{t('social.more')}</Link></p>
          )}
        </>
      )}

      <p className="news-credit">{t('social.credit')} · <Link href={`/${lang}/sources`}>{t('nav.sources')}</Link></p>
    </>
  );
}
