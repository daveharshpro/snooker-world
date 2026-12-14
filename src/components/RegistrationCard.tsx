import Link from 'next/link';
import type { Lang, T } from '@/lib/i18n';
import type { RegEntry } from '@/lib/registration';
import { countryName, fmtDateRange, fmtDateTime, fmtMoney, fmtDate, INDIAN_STATES } from '@/lib/format';
import { googleCalendarUrl } from '@/lib/calendar';
import { Countdown, ViewOriginal } from './Countdown';
import { SourceBadge, StatusChip } from './SourceBadge';

export function placeLabel(e: Pick<RegEntry, 'region' | 'state_code' | 'country_code' | 'city'>, lang: Lang) {
  const where = e.state_code ? INDIAN_STATES[e.state_code] ?? e.state_code : countryName(e.country_code, lang);
  return [e.city, where].filter(Boolean).join(', ');
}

export function feeText(e: RegEntry, t: T, lang: Lang) {
  const original = fmtMoney(e.entry_fee_amount, e.entry_fee_currency, lang);
  if (!original) return { main: null as string | null, sub: null as string | null };
  if (e.entry_fee_currency === 'INR') return { main: original, sub: null };
  const inr = e.entry_fee_inr ? fmtMoney(e.entry_fee_inr, 'INR', lang) : null;
  return { main: original, sub: inr ? t('reg.feeInr', { inr, date: fmtDate(e.fx_as_of, lang)! }) : t('reg.feeNoFx') };
}

export function RegistrationCard({ e, t, lang, siteUrl, headingLevel = 2, docs = 0, details = true }: {
  e: RegEntry; t: T; lang: Lang; siteUrl: string; headingLevel?: 2 | 3;
  /** Approved documents for the tournament (shown as a count on the details link). */
  docs?: number;
  /** Link to the tournament page; off on the tournament page itself. */
  details?: boolean;
}) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  const tourUrl = `/${lang}/tournaments/${e.tournament_slug}`;
  const deadline = fmtDateTime(e.closes_at, lang);
  const fee = feeText(e, t, lang);
  const place = placeLabel(e, lang);
  const pageUrl = `${siteUrl}${tourUrl}`;
  const shareText = t('reg.shareText', { name: e.tournament_name, deadline: deadline ?? t('reg.notAnnounced'), url: pageUrl });
  const calEvent = e.closes_at
    ? { uid: e.id, title: `${t('reg.deadline')}: ${e.tournament_name}`, closesAt: new Date(e.closes_at), description: t('reg.register'), url: e.official_register_url ?? pageUrl }
    : null;
  const ageRange = e.age_min && e.age_max ? `${e.age_min}–${e.age_max}` : e.age_max ? `≤ ${e.age_max}` : e.age_min ? `${e.age_min}+` : null;
  const ageText = ageRange ? (e.age_cutoff_date ? `${ageRange} (${fmtDate(e.age_cutoff_date, lang)})` : ageRange) : null;

  return (
    <article className="board" aria-labelledby={`t-${e.id}`}>
      <div className="board-head">
        <StatusChip status={e.status} t={t} />
        <span className={`chip ${e.region}`}>{t(`region.${e.region}`)}{place ? ` · ${place}` : ''}</span>
        <span className="chip level">
          {t(`level.${e.level}`)}{e.categories.length ? ` · ${e.categories.map((c) => t(`category.${c}`)).join(', ')}` : ''}
        </span>
      </div>
      <H id={`t-${e.id}`}>
        <Link href={tourUrl} lang={e.name_translated ? lang : e.name_lang}>{e.tournament_name}</Link>
      </H>
      <p className="meta">
        {e.organiser && <>{t('reg.organiser')}: {e.organiser}</>}
        {e.venue && <> · {t('reg.venue')}: {e.venue}</>}
      </p>

      <dl className="score-strip">
        <div className="cell">
          <dt>{e.status === 'upcoming' ? t('reg.opens') : t('reg.closesIn')}</dt>
          <dd className="digits">
            {e.status === 'upcoming' && e.opens_at
              ? <Countdown to={new Date(e.opens_at).toISOString()} units={{ d: t('cd.d'), h: t('cd.h'), m: t('cd.m') }} closedLabel={t('status.open')} />
              : e.closes_at
                ? <Countdown to={new Date(e.closes_at).toISOString()} units={{ d: t('cd.d'), h: t('cd.h'), m: t('cd.m') }} closedLabel={t('reg.deadlinePassed')} />
                : <span className="chip unverified">{t('ui.unverified')}</span>}
          </dd>
        </div>
        <div className="cell">
          <dt>{t('reg.deadline')}</dt>
          <dd>{deadline ?? <span className="chip unverified">{t('ui.unverified')}</span>}</dd>
        </div>
        <div className="cell">
          <dt>{t('reg.fee')}</dt>
          <dd>{fee.main ?? <span className="chip unverified">{t('ui.unverified')}</span>}{fee.sub && <small>{fee.sub}</small>}</dd>
        </div>
        <div className="cell">
          <dt>{t('reg.eventDates')}</dt>
          <dd>{fmtDateRange(e.starts_on, e.ends_on, lang) ?? <span className="chip unverified">{t('ui.unverified')}</span>}</dd>
        </div>
      </dl>

      <div className="board-body">
        {e.eligibility && (
          <div>
            <p lang={e.eligibility_translated ? lang : e.eligibility_lang ?? undefined}>
              <strong>{t('reg.eligibility')}:</strong> {e.eligibility}
              {ageText && <> · {t('reg.age')}: {ageText}</>}
              {!e.eligibility_translated && e.eligibility_lang && e.eligibility_lang !== lang && <> <small className="muted">({t('src.originalLanguage')})</small></>}
            </p>
            {e.eligibility_translated && e.eligibility_original && (
              <ViewOriginal label={t('src.viewOriginal')} text={e.eligibility_original} lang={e.eligibility_lang ?? 'en'} />
            )}
          </div>
        )}
        {e.name_translated && (
          <ViewOriginal label={`${t('src.viewOriginal')}: ${t('reg.tournament')}`} text={e.tournament_name_original} lang={e.name_lang} />
        )}

        <div className="actions">
          {e.official_register_url && e.status !== 'closed' ? (
            <a className="btn btn-primary external" href={e.official_register_url} rel="noopener noreferrer" target="_blank">
              {t('reg.register')}
            </a>
          ) : !e.official_register_url ? (
            <span className="note-missing">{t('reg.registerMissing')}</span>
          ) : null}
          {calEvent && e.status !== 'closed' && (
            <details className="cal">
              <summary className="btn btn-ghost">{t('reg.addCalendar')}</summary>
              <div className="menu">
                <a href={googleCalendarUrl(calEvent)} target="_blank" rel="noopener noreferrer">{t('reg.googleCalendar')}</a>
                <a href={`/api/ics/${e.id}?lang=${lang}`} download>{t('reg.icsFile')}</a>
              </div>
            </details>
          )}
          {details && (
            <Link className="btn btn-ghost" href={tourUrl}>
              {t('reg.details')}{docs > 0 ? ` · ${t('reg.docCount', { n: docs })}` : ''} →
            </Link>
          )}
          {e.status !== 'closed' && <Link className="btn btn-ghost" href={`/${lang}/alerts?t=${e.tournament_id}`}>{t('reg.remind')}</Link>}
          <a className="btn btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer">{t('reg.share')}</a>
        </div>

        <SourceBadge t={t} lang={lang} name={e.source_name} url={e.source_url} favicon={e.source_favicon} official={e.source_official}
          autoRead={e.verified_method === 'source'}
          publishedAt={e.source_published_at} lastCheckedAt={e.last_checked_at} verifiedAt={e.verified_at}
          pendingRecheck={e.verify_status === 'changed_needs_review'}
          machineTranslated={e.name_machine || e.eligibility_machine}
          showOriginalLanguage={!e.name_translated && e.name_lang !== lang} />
      </div>
    </article>
  );
}
