import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { LiveMatchCard } from '@/components/LiveMatchCard';
import { LiveScoresRefresh } from '@/components/LiveScoresRefresh';
import { fmtDateRange, fmtMoney, fmtRelative } from '@/lib/format';
import { getT, isLang, langInfo, type Lang } from '@/lib/i18n';
import { liveIsStale, refreshLive } from '@/lib/live/ingest';
import { istDay, matchLabels, matchTime } from '@/lib/live/labels';
import { eventMatches, getLiveEvent, liveVersion, type LiveMatch } from '@/lib/live/query';

export const dynamic = 'force-dynamic';

const TABS = ['live', 'schedule', 'results', 'prizes', 'players'] as const;
type Tab = (typeof TABS)[number];

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const e = await getLiveEvent(slug);
  return e ? { title: `${e.name} · ${getT(lang)('nav.live')}`, alternates: { canonical: `/${lang}/live/${slug}` } } : {};
}

export default async function LiveEventPage({ params, searchParams }: {
  params: Promise<{ lang: string; slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: raw, slug } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const e = await getLiveEvent(slug);
  if (!e) notFound();
  const sp = await searchParams;
  const tab: Tab = TABS.find((x) => x === sp.tab) ?? 'live';

  if (await liveIsStale()) after(refreshLive);
  const [matches, version] = await Promise.all([eventMatches(e.id), liveVersion()]);
  const labels = matchLabels(t);
  const time = matchTime(lang);
  const today = istDay(new Date());

  const live = matches.filter((m) => m.status === 'live' || m.status === 'on_break');
  const upcoming = matches.filter((m) => m.status === 'scheduled');
  const results = matches.filter((m) => m.status === 'finished' || m.status === 'walkover')
    .sort((a, b) => (b.round_no ?? 0) - (a.round_no ?? 0) || +(b.ended_at ?? 0) - +(a.ended_at ?? 0));
  const todayUp = upcoming.filter((m) => m.scheduled_at && istDay(m.scheduled_at) === today);
  const todayDone = results.filter((m) => m.ended_at && istDay(m.ended_at) === today);

  const byDay = group(upcoming, (m) => (m.scheduled_at ? istDay(m.scheduled_at) : ''));
  const byRound = group(results, (m) => m.round_name ?? '');
  const dayLabel = (d: string) => d === today ? t('live.today')
    : d ? new Intl.DateTimeFormat(langInfo(lang).intl, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`)) : t('live.tbd');

  const players = playerList(matches);
  const place = [e.venue, e.city, e.country].filter(Boolean).join(', ');
  const source = e.provider === 'snookerorg' ? 'snooker.org' : e.provider === 'wst' ? 'World Snooker Tour (wst.tv)' : 'CueScore';
  const stale = live.length > 0 && e.matches_checked_at && Date.now() - new Date(e.matches_checked_at).getTime() > 6 * 60_000;
  const card = (m: LiveMatch) => <LiveMatchCard key={m.id} m={m} labels={labels} time={time} lang={lang} />;
  const href = (x: Tab) => `/${lang}/live/${e.slug}${x === 'live' ? '' : `?tab=${x}`}`;

  return (
    <>
      <p className="crumbs"><Link href={`/${lang}/live`}>← {t('live.back')}</Link></p>
      <header className="panel le-hero">
        {e.image_url && <img className="le-hero-img" src={e.image_url} alt="" />}
        <div>
          <div className="le-chips">
            {live.length > 0 ? <span className="chip lm-live"><span className="live-dot" aria-hidden="true" />{t('live.liveCount', { n: live.length })}</span>
              : <span className={`chip ${e.status === 'upcoming' ? 'upcoming' : e.status === 'running' ? 'open' : ''}`}>{e.status === 'upcoming' ? t('live.soon') : e.status === 'running' ? t('live.running') : t('live.st.finished')}</span>}
            {e.level && <span className="chip">{t(`level.${e.level}`)}</span>}
            <span className={`chip ${e.region}`}>{t(`region.${e.region}`)}</span>
          </div>
          <h1 className="page-title">{e.name}</h1>
          <dl className="le-facts">
            <div><dt>{t('live.dates')}</dt><dd>{fmtDateRange(e.starts_on, e.ends_on, lang)}</dd></div>
            {place && <div><dt>{t('live.venue')}</dt><dd>{place}</dd></div>}
            {e.sponsor && <div><dt>{t('live.organiser')}</dt><dd>{e.sponsor}</dd></div>}
            {e.prizes?.[0] && <div><dt>{t('live.prizeFund')}</dt><dd>{t('live.winnerPrize', { amount: fmtMoney(e.prizes[0].money, e.prizes[0].currency ?? e.prize_currency, lang) ?? String(e.prizes[0].money) })}</dd></div>}
            {e.winner && <div><dt>🏆</dt><dd>{t('live.winner', { name: e.winner })}</dd></div>}
            {e.total > 0 && <div><dt>{t('live.matches')}</dt><dd>{t('live.progress', { played: e.played, total: e.total })}{e.current_round && e.status === 'running' ? ` · ${t('live.round', { r: e.current_round })}` : ''}</dd></div>}
          </dl>
          <p className="le-links">
            {e.official_url && <a className="btn btn-ghost btn-sm" href={e.official_url} target="_blank" rel="noopener">{t('live.officialSite')} ↗</a>}
            {e.tournament_slug && <Link className="btn btn-ghost btn-sm" href={`/${lang}/tournaments/${e.tournament_slug}`}>{t('live.tournamentPage')} →</Link>}
            <a className="btn btn-ghost btn-sm" href={e.source_url} target="_blank" rel="noopener">{t('live.source', { source })} ↗</a>
          </p>
        </div>
      </header>

      <LiveScoresRefresh version={version} label={t('live.auto')} />
      {stale && <p className="notice warn">{t('live.stale', { time: fmtRelative(e.matches_checked_at, lang) ?? '' })}</p>}

      <nav className="news-tabs" aria-label={e.name}>
        {TABS.map((x) => (
          <Link key={x} href={href(x)} aria-current={x === tab ? 'page' : undefined} data-tab={x}>
            <span className="ball" aria-hidden="true" />{t(`live.tab.${x}`)}
          </Link>
        ))}
      </nav>

      {tab === 'live' && (
        <>
          <section className="news-section" aria-labelledby="sec-now">
            <h2 id="sec-now"><span className="live-dot" aria-hidden="true" /> {t('live.now')}</h2>
            {live.length > 0 ? <div className="lm-grid">{live.map(card)}</div>
              : <p className="empty lm-empty">{t('live.noneNow')}{upcoming[0]?.scheduled_at && <> {t('live.nextAt', { time: time(upcoming[0].scheduled_at) })}</>}</p>}
          </section>
          {todayUp.length > 0 && (
            <section className="news-section" aria-labelledby="sec-today"><h2 id="sec-today">{t('live.laterToday')}</h2><div className="lm-grid">{todayUp.map(card)}</div></section>
          )}
          {todayDone.length > 0 && (
            <section className="news-section" aria-labelledby="sec-todaydone"><h2 id="sec-todaydone">{t('live.resultsToday')}</h2><div className="lm-grid">{todayDone.map(card)}</div></section>
          )}
          {matches.length === 0 && <p className="empty">{t('live.noMatches')}</p>}
        </>
      )}

      {tab === 'schedule' && (byDay.length ? byDay.map(([d, ms]) => (
        <section key={d} className="news-section"><h2>{dayLabel(d)}</h2><div className="lm-grid">{ms.map(card)}</div></section>
      )) : <p className="empty">{t('live.noSchedule')}</p>)}

      {tab === 'results' && (byRound.length ? byRound.map(([r, ms]) => (
        <section key={r} className="news-section"><h2>{r || t('live.tbd')}</h2><div className="lm-grid">{ms.map(card)}</div></section>
      )) : <p className="empty">{t('live.noResults')}</p>)}

      {tab === 'prizes' && (e.prizes?.length ? (
        <div className="table-wrap">
          <table className="plain">
            <thead><tr><th scope="col">{t('live.stage')}</th><th scope="col">{t('live.prize')}</th></tr></thead>
            <tbody>{e.prizes.map((p) => <tr key={p.round}><td>{p.round}</td><td>{fmtMoney(p.money, p.currency ?? e.prize_currency, lang) ?? p.money}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <p className="empty">{t('live.noPrizes')}</p>)}

      {tab === 'players' && (players.length ? (
        <div className="table-wrap">
          <table className="plain">
            <caption className="sr-only">{t('live.players', { n: players.length })}</caption>
            <thead><tr><th scope="col">{t('live.player')}</th><th scope="col">{t('live.country')}</th><th scope="col">{t('live.standing')}</th></tr></thead>
            <tbody>{players.map((p) => (
              <tr key={p.name}><td>{p.name}</td><td>{p.country ?? ''}</td><td>{p.outIn ? t('live.out', { round: p.outIn }) : t('live.stillIn')}</td></tr>
            ))}</tbody>
          </table>
        </div>
      ) : <p className="empty">{t('live.noPlayers')}</p>)}

      <p className="muted lm-sources">{t('live.source', { source })}{e.matches_checked_at && <> · {t('live.updated', { time: fmtRelative(e.matches_checked_at, lang) ?? '' })}</>}</p>
    </>
  );
}

function group<T>(xs: T[], key: (x: T) => string): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const x of xs) { const k = key(x); m.set(k, [...(m.get(k) ?? []), x]); }
  return [...m.entries()];
}

/** Everyone drawn in the event, with the round they went out in (if they have). */
function playerList(ms: LiveMatch[]) {
  const p = new Map<string, { name: string; country: string | null; outIn: string | null; lastRound: number }>();
  for (const m of [...ms].sort((a, b) => (a.round_no ?? 0) - (b.round_no ?? 0))) {
    for (const n of [1, 2] as const) {
      const name = n === 1 ? m.p1_name : m.p2_name; if (!name) continue;
      const cur = p.get(name) ?? { name, country: n === 1 ? m.p1_country : m.p2_country, outIn: null, lastRound: -1 };
      cur.lastRound = Math.max(cur.lastRound, m.round_no ?? 0);
      if (m.winner && m.winner !== n) cur.outIn = m.round_name ?? '—';
      p.set(name, cur);
    }
  }
  return [...p.values()].sort((a, b) => Number(!!a.outIn) - Number(!!b.outIn) || b.lastRound - a.lastRound || a.name.localeCompare(b.name));
}
