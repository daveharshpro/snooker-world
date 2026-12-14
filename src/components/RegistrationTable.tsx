import Link from 'next/link';
import type { Lang, T } from '@/lib/i18n';
import type { RegEntry } from '@/lib/registration';
import { fmtDate, fmtDateRange, fmtDateTime } from '@/lib/format';
import { feeText, placeLabel } from './RegistrationCard';
import { StatusChip } from './SourceBadge';

const DAY = 86_400_000;

function ageText(e: RegEntry, lang: Lang) {
  const r = e.age_min && e.age_max ? `${e.age_min}–${e.age_max}` : e.age_max ? `≤ ${e.age_max}` : e.age_min ? `${e.age_min}+` : null;
  if (r) return e.age_cutoff_date ? `${r} (${fmtDate(e.age_cutoff_date, lang)})` : r;
  return e.age_cutoff_date ? `${fmtDate(e.age_cutoff_date, lang)}` : null;
}

/** The registration table: one row per entry window, every column people compare before entering. */
export function RegistrationTable({ rows, t, lang, docs, caption, now = Date.now() }: {
  rows: RegEntry[]; t: T; lang: Lang; docs: Map<string, number>; caption: string; now?: number;
}) {
  return (
    <div className="table-wrap reg-table">
      <table className="reg">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{t('reg.tournament')}</th>
            <th scope="col">{t('reg.col.stage')}</th>
            <th scope="col">{t('reg.deadline')}</th>
            <th scope="col">{t('reg.opens')}</th>
            <th scope="col">{t('reg.eventDates')}</th>
            <th scope="col">{t('reg.col.location')}</th>
            <th scope="col">{t('reg.fee')}</th>
            <th scope="col">{t('reg.eligibility')}</th>
            <th scope="col">{t('reg.col.docs')}</th>
            <th scope="col">{t('reg.col.enter')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => {
            const fee = feeText(e, t, lang);
            const closes = e.closes_at ? new Date(e.closes_at).getTime() : null;
            const days = closes && closes > now ? Math.ceil((closes - now) / DAY) : null;
            const place = placeLabel(e, lang);
            const n = docs.get(e.tournament_id) ?? 0;
            const age = ageText(e, lang);
            const tourUrl = `/${lang}/tournaments/${e.tournament_slug}`;
            return (
              <tr key={e.id} className={e.region === 'india' ? 'in' : undefined}>
                <th scope="row" className="name">
                  <Link href={tourUrl} lang={e.name_translated ? lang : e.name_lang}>{e.tournament_name}</Link>
                  <small>
                    {t(`level.${e.level}`)}
                    {e.categories.length > 0 && <> · {e.categories.map((c) => t(`category.${c}`)).join(', ')}</>}
                  </small>
                  <small className="muted">{e.organiser ?? e.source_name}</small>
                </th>
                <td>
                  <StatusChip status={e.status} t={t} />
                  {days !== null && e.status !== 'upcoming' && (
                    <small className={days <= 3 ? 'urgent' : undefined}>{days <= 1 ? t('reg.lastDay') : t('reg.daysLeft', { n: days })}</small>
                  )}
                </td>
                <td className="num">{fmtDateTime(e.closes_at, lang) ?? <span className="muted">{t('reg.notYet')}</span>}</td>
                <td className="num">{e.opens_at ? fmtDate(e.opens_at, lang) : <span className="muted">—</span>}</td>
                <td className="num">{fmtDateRange(e.starts_on, e.ends_on, lang) ?? <span className="muted">{t('reg.notYet')}</span>}</td>
                <td>{place || t(`region.${e.region}`)}</td>
                <td className="num">{fee.main ?? <span className="muted">—</span>}{fee.sub && <small>{fee.sub}</small>}</td>
                <td className="elig">
                  {age && <span>{t('reg.age')}: {age}</span>}
                  {e.eligibility && <small title={e.eligibility}>{e.eligibility.length > 90 ? `${e.eligibility.slice(0, 88)}…` : e.eligibility}</small>}
                  {!age && !e.eligibility && <span className="muted">—</span>}
                </td>
                <td className="num">{n > 0 ? <Link href={`${tourUrl}#documents`}>{t('reg.docCount', { n })}</Link> : <span className="muted">—</span>}</td>
                <td className="act">
                  {e.official_register_url && e.status !== 'closed'
                    ? <a className="btn btn-primary btn-sm external" href={e.official_register_url} target="_blank" rel="noopener noreferrer">{t('reg.col.enter')}</a>
                    : <a className="external" href={e.source_url} target="_blank" rel="noopener noreferrer">{e.source_name}</a>}
                  <a className="howto" href={`#guide-${e.region === 'india' ? 'india' : 'intl'}`}>{t('reg.howToEnter')}</a>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
