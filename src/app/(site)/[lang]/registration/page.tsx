import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DEFAULT_LANG, getT, isLang, LANG_CODES, type Lang } from '@/lib/i18n';
import { cleanFilters, deadlineMonths, listRegistration, statesInUse, TIERS, tierOf, type Tier, type RegEntry } from '@/lib/registration';
import { documentCounts } from '@/lib/documents';
import { RegistrationCard } from '@/components/RegistrationCard';
import { RegistrationTable } from '@/components/RegistrationTable';
import { INDIAN_STATES } from '@/lib/format';
import { langInfo } from '@/lib/i18n';
import { chosenOrg } from '@/lib/org';
import { OrgBanner } from '@/components/OrgBanner';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getT(lang);
  return {
    title: t('reg.title'), description: t('reg.intro'),
    alternates: { canonical: `/${lang}/registration`, languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}/registration`]), ['x-default', `/${DEFAULT_LANG}/registration`]]) },
  };
}

const GROUPS = ['level', 'stage', 'state', 'month', 'organiser', 'none'] as const;
type Group = (typeof GROUPS)[number];
const STAGE_ORDER = ['closing_soon', 'open', 'upcoming', 'dates_unverified', 'closed'];

export default async function RegistrationPage({ params, searchParams }: Props) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const sp = await searchParams;
  const filters = cleanFilters(sp);
  const org = await chosenOrg(sp);
  // Table first: it lets people compare every tournament at a glance.
  const view = sp.view === 'cards' ? 'cards' : 'table';
  const group: Group = (GROUPS as readonly string[]).includes(String(sp.group)) ? (sp.group as Group) : 'level';
  const [entries, closed, months, states] = await Promise.all([
    listRegistration(lang, { ...filters, org }),
    filters.status ? Promise.resolve([] as RegEntry[]) : listRegistration(lang, { ...filters, org, closedUpcoming: true }),
    deadlineMonths(), statesInUse(),
  ]);
  const siteUrl = process.env.SITE_URL ?? 'http://localhost:3000';
  const anyFilter = Object.keys(filters).length > 0;
  const qs = (extra: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries({ ...filters, view, group, ...extra })
      .filter(([k, v]) => v && !(k === 'view' && v === 'table') && !(k === 'group' && v === 'level')) as [string, string][]);
    const s = p.toString();
    return s ? `?${s}` : `/${lang}/registration`;
  };
  const docs = await documentCounts([...new Set([...entries, ...closed].map((e) => e.tournament_id))]);
  const tiers = Object.keys(TIERS) as Tier[];
  const monthName = (m: string) => new Intl.DateTimeFormat(langInfo(lang).intl, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(m + '-01T00:00:00Z'));

  // Group the (India-first, biggest-first) list; each group keeps that order.
  const keyOf = (e: RegEntry): [string, string, number] => {
    switch (group) {
      case 'level': { const x = tierOf(e.level); return [x, t(`reg.tier.${x}`), tiers.indexOf(x)]; }
      case 'stage': return [e.status, t(`status.${e.status}`), STAGE_ORDER.indexOf(e.status)];
      case 'state': return e.region === 'india'
        ? [e.state_code ?? 'IN', e.state_code ? INDIAN_STATES[e.state_code] ?? e.state_code : t('region.india'), e.state_code ? 0 : 1]
        : ['world', t('region.global'), 2];
      case 'month': {
        if (!e.closes_at) return ['none', t('reg.notYet'), 99_999];
        const m = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date(e.closes_at)).slice(0, 7);
        return [m, monthName(m), Number(m.replace('-', ''))];
      }
      case 'organiser': { const o = e.organiser ?? e.source_name; return [o, o, 0]; }
      default: return ['all', '', 0];
    }
  };
  const map = new Map<string, { label: string; order: number; items: RegEntry[] }>();
  for (const e of entries) {
    const [k, label, order] = keyOf(e);
    if (!map.has(k)) map.set(k, { label, order, items: [] });
    map.get(k)!.items.push(e);
  }
  const groups = [...map.entries()].map(([key, g]) => ({ key, ...g }))
    .sort((a, b) => a.order - b.order || (group === 'organiser' || group === 'state' ? a.label.localeCompare(b.label) : 0));
  const show = (rows: RegEntry[], caption: string) => view === 'table'
    ? <RegistrationTable rows={rows} t={t} lang={lang} docs={docs} caption={caption} />
    : <div className="cards">{rows.map((e) => <RegistrationCard key={e.id} e={e} t={t} lang={lang} siteUrl={siteUrl} docs={docs.get(e.tournament_id) ?? 0} headingLevel={3} />)}</div>;
  const moreFilters = ['state', 'status', 'month', 'level'].some((k) => filters[k as keyof typeof filters]);

  return (
    <>
      <p className="eyebrow">{t('site.name')}</p>
      <h1 className="page-title">{t('reg.title')}</h1>
      <p className="lede">{t('reg.intro')}</p>
      <OrgBanner org={org} path={`/${lang}/registration`} text={(code) => t('ui.showingOrg', { org: code })} allLabel={t('ui.showAll')} />

      <details className="reg-guide" id="guide">
        <summary><span className="ball" aria-hidden="true" />{t('reg.guide.title')}</summary>
        <div className="reg-guide-grid">
          <section id="guide-india" aria-labelledby="g-india">
            <h2 id="g-india">{t('reg.guide.india.title')}</h2>
            <ol>{['s1', 's2', 's3', 's4', 's5'].map((k) => <li key={k}>{t(`reg.guide.india.${k}`)}</li>)}</ol>
          </section>
          <section id="guide-intl" aria-labelledby="g-intl">
            <h2 id="g-intl">{t('reg.guide.intl.title')}</h2>
            <ol>{['s1', 's2', 's3', 's4'].map((k) => <li key={k}>{t(`reg.guide.intl.${k}`)}</li>)}</ol>
          </section>
          <section aria-labelledby="g-check">
            <h2 id="g-check">{t('reg.guide.check.title')}</h2>
            <ul className="checklist">{['s1', 's2', 's3', 's4', 's5'].map((k) => <li key={k}>{t(`reg.guide.check.${k}`)}</li>)}</ul>
          </section>
        </div>
      </details>

      <nav className="news-tabs" aria-label={t('reg.levels')}>
        <Link href={qs({ tier: '' })} aria-current={!filters.tier ? 'page' : undefined} data-tab="all"><span className="ball" aria-hidden="true" />{t('reg.all')}</Link>
        {tiers.map((x) => (
          <Link key={x} href={qs({ tier: x })} aria-current={filters.tier === x ? 'page' : undefined} data-tab={`tier-${x}`}>
            <span className="ball" aria-hidden="true" />{t(`reg.tier.${x}`)}
          </Link>
        ))}
      </nav>
      <div className="reg-chips">
        <nav className="seg" aria-label={t('reg.fRegion')}>
          <Link href={qs({ region: '' })} scroll={false} aria-current={!filters.region ? 'true' : undefined}>{t('reg.everywhere')}</Link>
          <Link href={qs({ region: 'india' })} scroll={false} aria-current={filters.region === 'india' ? 'true' : undefined}>{t('region.india')}</Link>
          <Link href={qs({ region: 'global' })} scroll={false} aria-current={filters.region === 'global' ? 'true' : undefined}>{t('region.global')}</Link>
        </nav>
        <nav className="seg" aria-label={t('reg.fCategory')}>
          <Link href={qs({ category: '' })} scroll={false} aria-current={!filters.category ? 'true' : undefined}>{t('reg.allCategories')}</Link>
          {['open', 'junior', 'women', 'seniors', 'para', 'masters'].map((c) => (
            <Link key={c} href={qs({ category: c })} scroll={false} aria-current={filters.category === c ? 'true' : undefined}>{t(`category.${c}`)}</Link>
          ))}
        </nav>
      </div>

      <details className="filters more-filters" open={moreFilters || undefined}>
        <summary className="btn btn-ghost">{t('reg.moreFilters')}</summary>
        <form method="get">
          {view !== 'table' && <input type="hidden" name="view" value={view} />}
          {group !== 'level' && <input type="hidden" name="group" value={group} />}
          {filters.tier && <input type="hidden" name="tier" value={filters.tier} />}
          {filters.category && <input type="hidden" name="category" value={filters.category} />}
          {filters.region && <input type="hidden" name="region" value={filters.region} />}
          <Select name="level" label={t('reg.fLevel')} value={filters.level} all={t('reg.all')}
            options={tiers.flatMap((x) => TIERS[x] as readonly string[]).filter((l) => l !== 'other').map((l) => [l, t(`level.${l}`)])} />
          <Select name="state" label={t('reg.fState')} value={filters.state} all={t('reg.all')}
            options={states.map((s) => [s, INDIAN_STATES[s] ?? s])} />
          <Select name="status" label={t('reg.fStatus')} value={filters.status} all={t('reg.all')}
            options={['closing_soon', 'open', 'upcoming', 'dates_unverified', 'closed'].map((s) => [s, t(`status.${s}`)])} />
          <Select name="month" label={t('reg.fMonth')} value={filters.month} all={t('reg.all')}
            options={months.map((m) => [m, monthName(m)])} />
          <div className="actions">
            <button className="btn btn-primary" type="submit">{t('reg.apply')}</button>
            {anyFilter && <Link className="btn btn-ghost" href={`/${lang}/registration`}>{t('reg.reset')}</Link>}
          </div>
        </form>
      </details>

      <div className="listbar">
        <span role="status">{t('reg.count', { n: entries.length })} · {t('reg.sortSize')}</span>
        <div className="actions no-print">
          <nav className="seg" aria-label={t('reg.groupBy')}>
            <span className="seg-label">{t('reg.groupBy')}</span>
            {GROUPS.map((g) => (
              <a key={g} href={qs({ group: g })} aria-current={group === g ? 'true' : undefined}>{t(`reg.group.${g}`)}</a>
            ))}
          </nav>
          <nav className="seg" aria-label={`${t('reg.viewTable')} / ${t('reg.viewCards')}`}>
            <a href={qs({ view: 'table' })} aria-current={view === 'table' ? 'true' : undefined}>{t('reg.viewTable')}</a>
            <a href={qs({ view: 'cards' })} aria-current={view === 'cards' ? 'true' : undefined}>{t('reg.viewCards')}</a>
          </nav>
          <a className="btn btn-ghost" href={`/${lang}/registration/print${qs({})}`}>{t('reg.print')}</a>
        </div>
      </div>

      {entries.length === 0 ? (
        <p className="empty">{anyFilter ? t('reg.emptyFiltered') : t('reg.empty')}</p>
      ) : group === 'none' ? show(entries, t('reg.title')) : (
        groups.map((g) => (
          <section key={g.key} className="news-section reg-group" aria-labelledby={`grp-${g.key}`}>
            <div className="news-section-head">
              <h2 id={`grp-${g.key}`}>{g.label} <small className="muted">· {g.items.length}</small></h2>
              {group === 'level' && !filters.tier && <Link href={qs({ tier: g.key })}>{t('news.seeAll')} →</Link>}
            </div>
            {show(g.items, g.label)}
          </section>
        ))
      )}

      {closed.length > 0 && (
        <details className="reg-closed">
          <summary>{t('reg.closedSection')} <small className="muted">· {closed.length}</small></summary>
          <p className="muted">{t('reg.closedNote')}</p>
          {show(closed, t('reg.closedSection'))}
        </details>
      )}
    </>
  );
}

function Select({ name, label, value, all, options }: { name: string; label: string; value?: string; all: string; options: (string[])[] }) {
  return (
    <label className="field">
      {label}
      <select name={name} defaultValue={value ?? ''}>
        <option value="">{all}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
