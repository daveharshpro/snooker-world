import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { LiveMatchCard } from '@/components/LiveMatchCard';
import { LiveScoresRefresh } from '@/components/LiveScoresRefresh';
import { fmtDateRange, fmtMoney, fmtRelative } from '@/lib/format';
import { getT, isLang, LANG_CODES, type Lang } from '@/lib/i18n';
import { liveIsStale, refreshLive } from '@/lib/live/ingest';
import { matchLabels, matchTime } from '@/lib/live/labels';
import { lastCycle, listLiveEvents, liveMatches, liveVersion, runningTournaments, type LiveEvent, type RunningTournament } from '@/lib/live/query';
import { ORGS } from '@/lib/news/orgs';
import { chosenOrg } from '@/lib/org';

export const dynamic = 'force-dynamic';

const TABS = ['all', 'india', 'global'] as const;
type Tab = (typeof TABS)[number];

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getT(lang);
  return {
    title: t('nav.live'), description: t('live.intro'),
    alternates: { canonical: `/${lang}/live`, languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}/live`]), ['x-default', '/hi/live']]) },
  };
}

export default async function LivePage({ params, searchParams }: {
  params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const sp = await searchParams;
  const tab: Tab = TABS.find((x) => x === sp.tab) ?? 'all';
  const org = await chosenOrg(sp);

  if (await liveIsStale()) after(refreshLive);
  const [matches, events, running, upcomingDb, version, cycle] = await Promise.all([
    liveMatches(org), listLiveEvents(org), runningTournaments(org), runningTournaments(org, true), liveVersion(), lastCycle(),
  ]);
  const inTab = (region: string) => tab === 'all' || region === tab;
  const eventRegion = new Map(events.map((e) => [e.id, e.region]));
  const now = matches.filter((m) => inTab(eventRegion.get(m.event_id) ?? 'global'));
  const evs = events.filter((e) => inTab(e.region));
  const playing = evs.filter((e) => e.status === 'running');
  const soon = evs.filter((e) => e.status === 'upcoming');
  const done = evs.filter((e) => e.status === 'finished');
  const others = running.filter((r) => inTab(r.region));
  const soonDb = upcomingDb.filter((r) => inTab(r.region));
  const nextAt = playing.map((e) => e.next_at).filter((d): d is Date => !!d).sort((a, b) => +a - +b)[0];

  const labels = matchLabels(t);
  const time = matchTime(lang);
  const href = (to: Tab) => `/${lang}/live${to === 'all' ? '' : `?tab=${to}`}`;
  const tabLabel = (x: Tab) => (x === 'all' ? t('reg.all') : x === 'india' ? t('region.india') : t('live.international'));

  return (
    <>
      <h1 className="page-title">{t('nav.live')}</h1>
      <p className="lede">{t('live.intro')}</p>
      <LiveScoresRefresh version={version} label={t('live.auto')} />

      {org && (
        <div className="org-banner">
          <img src={ORGS[org].logo} alt="" width={ORGS[org].width} height={ORGS[org].height} />
          <p><b>{t('ui.showingOrg', { org: ORGS[org].code })}</b><span lang="en">{ORGS[org].name}</span></p>
          <a className="btn btn-ghost" href={`/${lang}/live?org=all`}>{t('ui.showAll')}</a>
        </div>
      )}

      <nav className="news-tabs" aria-label={t('live.regions')}>
        {TABS.map((x) => (
          <Link key={x} href={href(x)} aria-current={x === tab ? 'page' : undefined} data-tab={x}>
            <span className="ball" aria-hidden="true" />{tabLabel(x)}
          </Link>
        ))}
      </nav>

      <section className="news-section" aria-labelledby="sec-now">
        <h2 id="sec-now"><span className="live-dot" aria-hidden="true" /> {t('live.now')}{now.length > 0 && <span className="count"> · {now.length}</span>}</h2>
        {now.length > 0 ? (
          <div className="lm-grid">
            {now.map((m) => <LiveMatchCard key={m.id} m={m} labels={labels} time={time} showEvent lang={lang} />)}
          </div>
        ) : (
          others.some((r) => r.live_scores_url) ? (
            <div className="empty lm-empty">
              {others.filter((r) => r.live_scores_url).map((r) => (
                <p key={r.id}>{t('live.elsewhere', { name: r.name })}{' '}
                  <a className="btn btn-primary btn-sm" href={r.live_scores_url!} target="_blank" rel="noopener">{t('live.officialLive')} ↗</a></p>
              ))}
            </div>
          ) : <p className="empty lm-empty">{t('live.noneNow')}{nextAt && <> {t('live.nextAt', { time: time(nextAt) })}</>}</p>
        )}
      </section>

      {(playing.length > 0 || others.length > 0) && (
        <section className="news-section" aria-labelledby="sec-running">
          <h2 id="sec-running">{t('live.running')}</h2>
          <div className="le-grid">
            {playing.map((e) => <EventCard key={e.id} e={e} lang={lang} t={t} time={time} />)}
            {others.map((r) => <TournamentCard key={r.id} r={r} lang={lang} t={t} />)}
          </div>
        </section>
      )}

      {playing.length === 0 && others.length === 0 && (
        <p className="empty">{t('live.empty')}</p>
      )}

      {(soon.length > 0 || soonDb.length > 0) && (
        <section className="news-section" aria-labelledby="sec-soon">
          <h2 id="sec-soon">{t('live.soon')}</h2>
          <div className="le-grid">
            {soon.map((e) => <EventCard key={e.id} e={e} lang={lang} t={t} time={time} />)}
            {soonDb.map((r) => <TournamentCard key={r.id} r={r} lang={lang} t={t} soon />)}
          </div>
        </section>
      )}

      {done.length > 0 && (
        <section className="news-section" aria-labelledby="sec-done">
          <h2 id="sec-done">{t('live.finished')}</h2>
          <div className="le-grid">{done.map((e) => <EventCard key={e.id} e={e} lang={lang} t={t} time={time} />)}</div>
        </section>
      )}

      <p className="muted lm-sources">
        {t('live.sources')}
        {cycle && <> {t('live.updated', { time: fmtRelative(cycle, lang) ?? '' })}</>}
      </p>
    </>
  );
}

type T = ReturnType<typeof getT>;

function topPrize(e: LiveEvent) {
  const p = e.prizes?.[0];
  return p ? { money: p.money, currency: p.currency ?? e.prize_currency } : null;
}

function EventCard({ e, lang, t, time }: { e: LiveEvent; lang: Lang; t: T; time: (d: Date) => string }) {
  const prize = topPrize(e);
  const place = [e.venue, e.city, e.country].filter(Boolean).join(', ');
  return (
    <Link className="panel le-card" href={`/${lang}/live/${e.slug}`}>
      {e.image_url && <img className="le-img" src={e.image_url} alt="" loading="lazy" />}
      <div className="le-chips">
        {e.live > 0 ? <span className="chip lm-live"><span className="live-dot" aria-hidden="true" />{t('live.liveCount', { n: e.live })}</span>
          : e.status === 'upcoming' ? <span className="chip upcoming">{t('live.soon')}</span>
          : e.status === 'finished' ? <span className="chip">{t('live.st.finished')}</span>
          : <span className="chip open">{t('live.running')}</span>}
        {e.level && <span className="chip">{t(`level.${e.level}`)}</span>}
        <span className={`chip ${e.region}`}>{t(`region.${e.region}`)}</span>
      </div>
      <h3>{e.name}</h3>
      <p className="le-meta">{fmtDateRange(e.starts_on, e.ends_on, lang)}{place && <> · {place}</>}</p>
      {e.winner && <p className="le-winner">🏆 {t('live.winner', { name: e.winner })}</p>}
      {!e.winner && e.current_round && e.status === 'running' && <p className="le-meta">{t('live.round', { r: e.current_round })}</p>}
      {e.total > 0 && e.status !== 'upcoming' && (
        <div className="le-progress" aria-label={t('live.progress', { played: e.played, total: e.total })}>
          <span style={{ width: `${Math.round((e.played / e.total) * 100)}%` }} />
        </div>
      )}
      <p className="le-foot">
        {e.total > 0 && e.status !== 'upcoming' && <span>{t('live.progress', { played: e.played, total: e.total })}</span>}
        {e.next_at && e.status !== 'finished' && <span>{t('live.nextAt', { time: time(e.next_at) })}</span>}
        {prize && <span>{t('live.winnerPrize', { amount: fmtMoney(prize.money, prize.currency, lang) ?? String(prize.money) })}</span>}
      </p>
    </Link>
  );
}

function TournamentCard({ r, lang, t, soon }: { r: RunningTournament; lang: Lang; t: T; soon?: boolean }) {
  const place = [r.venue, r.city].filter(Boolean).join(', ');
  return (
    <div className="panel le-card">
      {r.image_url && <img className="le-img" src={r.image_url} alt="" loading="lazy" />}
      <div className="le-chips">
        {soon ? <span className="chip upcoming">{t('live.soon')}</span> : <span className="chip open">{t('live.running')}</span>}
        <span className="chip">{t(`level.${r.level}`)}</span>
        <span className={`chip ${r.region}`}>{t(`region.${r.region}`)}</span>
      </div>
      <h3><Link href={`/${lang}/tournaments/${r.slug}`}>{r.name}</Link></h3>
      <p className="le-meta">{r.ends_on ? fmtDateRange(r.starts_on, r.ends_on, lang) : t('live.from', { date: fmtDateRange(r.starts_on, null, lang) ?? '' })}{place && <> · {place}</>}{r.organiser && <> · {r.organiser}</>}</p>
      {r.prize_fund && r.prize_currency && <p className="le-meta">{t('live.prizeTotal', { amount: fmtMoney(r.prize_fund, r.prize_currency, lang) ?? r.prize_fund })}</p>}
      {!soon && (r.live_scores_url || r.source_official !== false) && <p className="le-nofeed">{r.live_scores_url ? t('live.officialLiveNote') : t('live.noFeed')}</p>}
      {!soon && r.live_scores_url && <p className="le-cta"><a className="btn btn-primary btn-sm" href={r.live_scores_url} target="_blank" rel="noopener"><span className="live-dot" aria-hidden="true" /> {t('live.officialLive')} ↗</a></p>}
      <p className="le-foot">
        {r.official_url && <a href={r.official_url} target="_blank" rel="noopener">{r.source_official === false ? t('live.newsReport') : t('live.officialSite')} ↗</a>}
        <Link href={`/${lang}/tournaments/${r.slug}`}>{r.documents > 0 ? t('live.documents', { n: r.documents }) : t('live.tournamentPage')} →</Link>
      </p>
    </div>
  );
}
