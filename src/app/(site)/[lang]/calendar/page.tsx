import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DEFAULT_LANG, getT, isLang, LANG_CODES, type Lang } from '@/lib/i18n';
import { addDays, addMonths, isMonth, loadCalendar, monthOf, monthWeeks, today, type CalFilters } from '@/lib/cal';
import { isTier, TIERS, type Tier } from '@/lib/registration';
import { chosenOrg } from '@/lib/org';
import { OrgBanner } from '@/components/OrgBanner';
import { CalHover } from '@/components/calendar/CalHover';
import { Agenda, agendaDays, fmtMonth, Legend, MonthGrid, Spotlight, Timeline, type SpotItem } from '@/components/calendar/views';
import './calendar.css';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getT(lang);
  return {
    title: t('nav.calendar'), description: t('cal.intro'),
    alternates: { canonical: `/${lang}/calendar`, languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}/calendar`]), ['x-default', `/${DEFAULT_LANG}/calendar`]]) },
  };
}

const CATS = ['open', 'junior', 'women', 'seniors', 'para', 'masters'];
/** How far ahead "Entries open now" also lists entries about to open. */
const SOON_DAYS = 45;

export default async function CalendarPage({ params, searchParams }: Props) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) || undefined;

  const now = today();
  const month = isMonth(one('m')) ? one('m')! : monthOf(now);
  const view = one('view') === 'timeline' ? 'timeline' : 'month';
  const f: CalFilters = {};
  const region = one('region'); if (region === 'india' || region === 'global') f.region = region;
  const tier = one('tier'); if (isTier(tier)) f.tier = tier;
  const category = one('category'); if (category && CATS.includes(category)) f.category = category;
  f.org = await chosenOrg(sp);

  // Month view: whole weeks around the month. Timeline: this month and the next two.
  const weeks = monthWeeks(month);
  const monthFrom = `${month}-01`;
  const monthTo = addDays(`${addMonths(month, 1)}-01`, -1);
  const tlTo = addDays(`${addMonths(month, 3)}-01`, -1);
  const [items, soon] = await Promise.all([
    view === 'timeline' ? loadCalendar(lang, monthFrom, tlTo, f) : loadCalendar(lang, weeks[0][0], weeks.at(-1)![6], f),
    loadCalendar(lang, now, addDays(now, SOON_DAYS), f),
  ]);

  // Entries taking entries now (closing soonest first), then those about to open.
  const spot: SpotItem[] = soon.flatMap((x) => x.windows.map((w) => ({ x, w })))
    .filter(({ w }) => (w.status === 'open' || w.status === 'closing_soon') && w.closesAt
      || w.status === 'upcoming' && w.opensAt && w.opensAt.slice(0, 10) <= addDays(now, SOON_DAYS))
    .sort((a, b) => Number(a.w.status === 'upcoming') - Number(b.w.status === 'upcoming')
      || (a.w.status === 'upcoming' ? (a.w.opensAt ?? '').localeCompare(b.w.opensAt ?? '') : (a.w.closesAt ?? '').localeCompare(b.w.closesAt ?? '')))
    .slice(0, 12);

  const rangeTo = view === 'timeline' ? tlTo : monthTo;
  const agenda = agendaDays(items, monthFrom, rangeTo);
  const rangeTitle = view === 'timeline' ? `${fmtMonth(month, lang)} – ${fmtMonth(addMonths(month, 2), lang)}` : fmtMonth(month, lang);
  const siteUrl = process.env.SITE_URL ?? 'http://localhost:3000';

  const base = { m: month === monthOf(now) ? '' : month, view: view === 'month' ? '' : view, region: f.region ?? '', tier: f.tier ?? '', category: f.category ?? '' };
  const qs = (extra: Partial<typeof base>) => {
    const p = new URLSearchParams(Object.entries({ ...base, ...extra }).filter(([, v]) => v) as [string, string][]);
    const s = p.toString();
    return s ? `?${s}` : `/${lang}/calendar`;
  };
  const tiers = Object.keys(TIERS) as Tier[];

  return (
    <>
      <p className="eyebrow">{t('site.name')}</p>
      <h1 className="page-title">{t('nav.calendar')}</h1>
      <p className="lede">{t('cal.intro')}</p>
      <OrgBanner org={f.org} path={`/${lang}/calendar`} text={(code) => t('ui.showingOrg', { org: code })} allLabel={t('ui.showAll')} />

      <nav className="news-tabs" aria-label={t('reg.levels')}>
        <Link href={qs({ tier: '' })} scroll={false} aria-current={!f.tier ? 'page' : undefined} data-tab="all"><span className="ball" aria-hidden="true" />{t('reg.all')}</Link>
        {tiers.map((x) => (
          <Link key={x} href={qs({ tier: x })} scroll={false} aria-current={f.tier === x ? 'page' : undefined} data-tab={`tier-${x}`}>
            <span className="ball" aria-hidden="true" />{t(`reg.tier.${x}`)}
          </Link>
        ))}
      </nav>
      <div className="reg-chips">
        <nav className="seg" aria-label={t('reg.fRegion')}>
          <Link href={qs({ region: '' })} scroll={false} aria-current={!f.region ? 'true' : undefined}>{t('reg.everywhere')}</Link>
          <Link href={qs({ region: 'india' })} scroll={false} aria-current={f.region === 'india' ? 'true' : undefined}>{t('region.india')}</Link>
          <Link href={qs({ region: 'global' })} scroll={false} aria-current={f.region === 'global' ? 'true' : undefined}>{t('region.global')}</Link>
        </nav>
        <nav className="seg" aria-label={t('reg.fCategory')}>
          <Link href={qs({ category: '' })} scroll={false} aria-current={!f.category ? 'true' : undefined}>{t('reg.allCategories')}</Link>
          {CATS.map((c) => (
            <Link key={c} href={qs({ category: c })} scroll={false} aria-current={f.category === c ? 'true' : undefined}>{t(`category.${c}`)}</Link>
          ))}
        </nav>
      </div>

      <Spotlight list={spot} now={now} t={t} lang={lang} />

      <CalHover className="panel cal-board">
        <div className="cal-toolbar">
          <div className="cal-monthnav">
            <Link className="ctrl cal-arrow" href={qs({ m: addMonths(month, -1) })} scroll={false} aria-label={t('cal.prevMonth')}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
            </Link>
            <h2 className="cal-title" aria-live="polite">{rangeTitle}</h2>
            <Link className="ctrl cal-arrow" href={qs({ m: addMonths(month, 1) })} scroll={false} aria-label={t('cal.nextMonth')}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
            </Link>
            {month !== monthOf(now) && <Link className="ctrl" href={qs({ m: '' })} scroll={false}>{t('cal.today')}</Link>}
          </div>
          <nav className="seg" aria-label={t('cal.views')}>
            <Link href={qs({ view: '' })} scroll={false} aria-current={view === 'month' ? 'true' : undefined}>{t('cal.viewMonth')}</Link>
            <Link href={qs({ view: 'timeline' })} scroll={false} aria-current={view === 'timeline' ? 'true' : undefined}>{t('cal.viewTimeline')}</Link>
          </nav>
        </div>
        <Legend t={t} />
        {view === 'month'
          ? <MonthGrid weeks={weeks} month={month} items={items} agenda={agenda} now={now} t={t} lang={lang} />
          : <Timeline from={monthFrom} to={tlTo} items={items} now={now} t={t} lang={lang} />}
      </CalHover>

      <Agenda days={agenda} now={now} title={t('cal.dayByDay', { month: rangeTitle })} siteUrl={siteUrl} t={t} lang={lang}
        showToday={now >= monthFrom && now <= rangeTo} />

      <p className="cal-note muted">{t('cal.note')} <Link href={`/${lang}/sources`}>{t('nav.sources')}</Link></p>
    </>
  );
}
