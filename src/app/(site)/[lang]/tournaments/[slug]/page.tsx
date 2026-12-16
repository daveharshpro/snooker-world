import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DEFAULT_LANG, getT, isLang, LANG_CODES, type Lang } from '@/lib/i18n';
import { getTournament, listRegistration, relatedNews, tournamentUpdates, type TournamentUpdate } from '@/lib/registration';
import type { T } from '@/lib/i18n';
import { RegistrationCard, placeLabel } from '@/components/RegistrationCard';
import { SourceBadge } from '@/components/SourceBadge';
import { fmtDate, fmtDateRange, fmtDateTime, fmtRelative } from '@/lib/format';
import { listDocuments } from '@/lib/documents';
import { liveEventFor } from '@/lib/live/query';
import { feeText } from '@/components/RegistrationCard';
import { ViewOriginal } from '@/components/Countdown';

export const revalidate = 300;

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const tour = await getTournament(lang, slug);
  if (!tour) return {};
  return {
    title: tour.name,
    alternates: {
      canonical: `/${lang}/tournaments/${slug}`,
      languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}/tournaments/${slug}`]), ['x-default', `/${DEFAULT_LANG}/tournaments/${slug}`]]),
    },
  };
}

export default async function TournamentPage({ params }: Props) {
  const { lang: raw, slug } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const tour = await getTournament(lang, slug);
  if (!tour) notFound();
  const [windows, news, docs, liveSlug] = await Promise.all([
    listRegistration(lang, { tournamentId: tour.id, includeClosed: true }),
    relatedNews(tour.id),
    listDocuments(tour.id),
    liveEventFor(tour.id),
  ]);
  const updates = await tournamentUpdates(tour.id);
  // Lifecycle, from announcement to the end of the event.
  const now = Date.now();
  const time = (d: Date | null | undefined) => (d ? new Date(d).getTime() : null);
  const opens = windows.map((w) => time(w.opens_at)).filter((x): x is number => x != null);
  const closes = windows.map((w) => time(w.closes_at)).filter((x): x is number => x != null);
  const draw = docs.find((d) => d.kind === 'schedule');
  const end = time(tour.ends_on) != null ? time(tour.ends_on)! + 86400_000 : null;
  const steps: { key: string; at: number | null; label: string; when: string | null }[] = [
    // The source's own publication date; when unknown and we found it late (after entries closed), no date is shown.
    { key: 'announced', at: time(tour.announced_at ?? tour.created_at), label: t('tour.stage.announced'),
      when: tour.announced_at ? fmtDate(tour.announced_at, lang)
        : windows.some((w) => w.closes_at && new Date(w.closes_at) < new Date(tour.created_at)) ? null : fmtDate(tour.created_at, lang) },
    { key: 'entriesOpen', at: opens.length ? Math.min(...opens) : null, label: t('tour.stage.entriesOpen'), when: opens.length ? fmtDate(new Date(Math.min(...opens)), lang) : null },
    { key: 'entriesClose', at: closes.length ? Math.max(...closes) : null, label: t('tour.stage.entriesClose'), when: closes.length ? fmtDateTime(new Date(Math.max(...closes)), lang) : null },
    { key: 'draw', at: draw ? time(draw.created_at) : null, label: t('tour.stage.draw'), when: draw ? fmtDate(draw.created_at, lang) : null },
    { key: 'event', at: time(tour.starts_on), label: t('tour.stage.event'), when: fmtDateRange(tour.starts_on, tour.ends_on, lang) },
    { key: 'finished', at: end, label: t('tour.stage.finished'), when: tour.ends_on ? fmtDate(tour.ends_on, lang) : null },
  ];
  const doneIdx = tour.event_status === 'completed' ? steps.length - 1 : steps.reduce((last, s, i) => (s.at != null && s.at <= now ? i : last), 0);
  const register = windows.find((w) => w.official_register_url && w.status !== 'closed')?.official_register_url ?? null;
  const ageRule = (w: (typeof windows)[number]) => {
    const range = w.age_min && w.age_max ? `${w.age_min}–${w.age_max}` : w.age_max ? t('tour.ageUnder', { n: w.age_max }) : w.age_min ? t('tour.ageOver', { n: w.age_min }) : null;
    return range && w.age_cutoff_date ? `${range} · ${t('tour.ageOn', { date: fmtDate(w.age_cutoff_date, lang)! })}` : range;
  };
  const siteUrl = process.env.SITE_URL ?? 'http://localhost:3000';
  const place = placeLabel({ region: tour.region as 'india' | 'global', state_code: tour.state_code, country_code: tour.country_code, city: tour.city }, lang);

  // schema.org Event, only with verified facts.
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'SportsEvent', name: tour.name_original, sport: 'Snooker',
    ...(tour.starts_on && { startDate: new Date(tour.starts_on).toISOString().slice(0, 10) }),
    ...(tour.ends_on && { endDate: new Date(tour.ends_on).toISOString().slice(0, 10) }),
    eventStatus: 'https://schema.org/EventScheduled',
    ...(tour.image_url && { image: tour.image_url }),
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    ...(tour.venue || place ? { location: { '@type': 'Place', name: tour.venue ?? place, address: place || undefined } } : {}),
    ...(tour.organiser && { organizer: { '@type': 'Organization', name: tour.organiser } }),
    ...(tour.official_url && { url: tour.official_url }),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <p className="eyebrow">{t(`level.${tour.level}`)} · {t(`region.${tour.region}`)}</p>
      <h1 className="page-title" lang={tour.name_translated ? lang : tour.name_lang}>{tour.name}</h1>
      {tour.name_translated && <ViewOriginal label={t('src.viewOriginal')} text={tour.name_original} lang={tour.name_lang} />}
      {tour.image_url && (
        // Poster from the organiser's official page, shown at its own size and linked to the source.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="tour-poster" src={tour.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
      )}

      {tour.event_status !== 'scheduled' && (
        <p className={`event-banner ${tour.event_status}`} role="status">{t(`tour.status.${tour.event_status}`)}</p>
      )}

      <ol className="timeline" aria-label={t('tour.timeline')}>
        {steps.map((s, i) => (
          <li key={s.key} className={i < doneIdx ? 'done' : i === doneIdx ? 'current' : 'next'}>
            <span className="dot" aria-hidden="true" />
            <b>{s.label}</b>
            <small>{s.when ?? t('reg.notAnnounced')}</small>
          </li>
        ))}
      </ol>

      <div className="tour-facts panel">
        <dl>
          <div><dt>{t('reg.eventDates')}</dt><dd>{fmtDateRange(tour.starts_on, tour.ends_on, lang) ?? t('ui.unverified')}</dd></div>
          <div><dt>{t('tour.location')}</dt><dd>{[tour.venue, place].filter(Boolean).join(', ') || t('ui.unverified')}</dd></div>
          {tour.organiser && <div><dt>{t('reg.organiser')}</dt><dd>{tour.organiser}</dd></div>}
          <div><dt>{t('reg.fCategory')}</dt><dd>{tour.categories.map((c) => t(`category.${c}`)).join(', ')}</dd></div>
        </dl>
        <div className="actions">
          {register && <a className="btn btn-primary external" href={register} target="_blank" rel="noopener noreferrer">{t('reg.register')}</a>}
          {liveSlug && <a className="btn btn-ghost" href={`/${lang}/live/${liveSlug}`}>{t('nav.live')}</a>}
          {docs.length > 0 && <a className="btn btn-ghost" href="#documents">{t('tour.documents')} · {docs.length}</a>}
          {tour.official_url && <a className="btn btn-ghost external" href={tour.official_url} target="_blank" rel="noopener noreferrer">{tour.source_official === false ? t('live.newsReport') : t('tour.officialSite')}</a>}
        </div>
        {tour.official_url && (
          <SourceBadge t={t} lang={lang} name={tour.source_name ?? tour.organiser ?? ''} url={tour.official_url} official={tour.source_official !== false}
            autoRead={tour.read_method === 'rules' || tour.read_method === 'claude'} verifiedAt={tour.verified_at} lastCheckedAt={tour.tracked_at ?? tour.updated_at} />
        )}
        {tour.auto_updated_at && <p className="muted" style={{ margin: 0 }}><small>🔄 {t('tour.autoUpdated', { when: fmtRelative(tour.auto_updated_at, lang) ?? '' })}</small></p>}
      </div>

      <section className="news-section" aria-labelledby="enter-h">
        <h2 id="enter-h">{t('tour.howToEnter')}</h2>
        {windows.length === 0 ? <p className="empty">{t('tour.noEntryYet')}</p> : (
          <div className="cards">
            {windows.map((e) => <RegistrationCard key={e.id} e={e} t={t} lang={lang} siteUrl={siteUrl} headingLevel={3} details={false} />)}
          </div>
        )}
      </section>

      {windows.length > 0 && (
        <section className="news-section" aria-labelledby="elig-h">
          <h2 id="elig-h">{t('tour.eligibility')}</h2>
          <div className="elig-grid">
            {windows.map((w) => {
              const fee = feeText(w, t, lang);
              const age = ageRule(w);
              return (
                <article key={w.id} className="panel elig">
                  <h3>{w.categories.map((c) => t(`category.${c}`)).join(', ')}</h3>
                  <dl>
                    <div><dt>{t('tour.whoCanEnter')}</dt><dd lang={w.eligibility_translated ? lang : w.eligibility_lang ?? undefined}>{w.eligibility ?? t('ui.unverified')}</dd></div>
                    <div><dt>{t('reg.age')}</dt><dd>{age ?? t('tour.noAgeLimit')}</dd></div>
                    <div><dt>{t('reg.fee')}</dt><dd>{fee.main ?? t('ui.unverified')}{fee.sub && <small> · {fee.sub}</small>}</dd></div>
                    <div><dt>{t('reg.opens')}</dt><dd>{fmtDateTime(w.opens_at, lang) ?? t('reg.notAnnounced')}</dd></div>
                    <div><dt>{t('reg.deadline')}</dt><dd>{fmtDateTime(w.closes_at, lang) ?? t('reg.notAnnounced')}</dd></div>
                  </dl>
                  {w.official_register_url && w.status !== 'closed'
                    ? <a className="btn btn-primary external" href={w.official_register_url} target="_blank" rel="noopener noreferrer">{t('reg.register')}</a>
                    : !w.official_register_url && <p className="note-missing">{t('reg.registerMissing')}</p>}
                </article>
              );
            })}
          </div>
          <p className="muted"><small>{t('tour.checkOfficial')}</small></p>
        </section>
      )}

      {updates.length > 0 && (
        <section className="news-section" aria-labelledby="upd-h">
          <h2 id="upd-h">{t('tour.updates')}</h2>
          <ul className="update-list">
            {updates.map((u) => <li key={u.id}><UpdateLine u={u} t={t} lang={lang} /></li>)}
          </ul>
        </section>
      )}

      <section className="news-section" id="documents" aria-labelledby="docs-h">
        <h2 id="docs-h">{t('tour.documents')}</h2>
        {docs.length === 0 ? <p className="empty">{t('tour.noDocuments')}</p> : (
          <ul className="doc-list">
            {docs.map((d) => (
              <li key={d.id}>
                <a href={d.url} target="_blank" rel="noopener noreferrer">
                  <span className={`doc-icon ft-${d.file_type ?? 'page'}`} aria-hidden="true">{(d.file_type ?? 'page') === 'page' ? '🔗' : (d.file_type ?? '').toUpperCase()}</span>
                  <span className="doc-text">
                    <b>{d.title}</b>
                    <small><span className="chip">{t(`tour.doc.${d.kind}`)}</span> {d.url_host}</small>
                  </span>
                  <span className="doc-open" aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <h2>{t('nav.news')}</h2>
      {news.length === 0 ? <p className="lede">{t('news.empty')}</p> : (
        <ul>
          {news.map((n) => (
            <li key={n.url}>
              <a href={n.url} target="_blank" rel="noopener noreferrer" lang={n.language}>{n.title_original}</a>
              {' · '}{n.source}{n.published_at ? ` · ${fmtRelative(n.published_at, lang)}` : ''}
            </li>
          ))}
        </ul>
      )}
      <h2>{t('nav.live')}</h2>
      <p className="lede">{t('tour.results')}</p>
    </>
  );
}

/** "Entry deadline: 29 Jan, 11:59 pm → 5 Feb, 11:59 pm · from bsfi.net · 2 hours ago" */
function UpdateLine({ u, t, lang }: { u: TournamentUpdate; t: T; lang: Lang }) {
  const show = (v: string | null) => {
    if (v == null || v === '') return null;
    if (/_at$/.test(u.field)) return fmtDateTime(new Date(v), lang);
    if (/(_on|_date)$/.test(u.field)) return fmtDate(new Date(v), lang);
    if (u.field === 'event_status') return t(`tour.statusWord.${v}`);
    if (u.field === 'level') return t(`level.${v}`);
    if (u.field === 'categories') return v.split(', ').map((c) => t(`category.${c}`)).join(', ');
    return v;
  };
  const from = show(u.old_value), to = show(u.new_value);
  let srcHost = '';
  try { srcHost = u.evidence_url ? new URL(u.evidence_url).hostname.replace(/^www\./, '') : ''; } catch { /* keep empty */ }
  return (
    <>
      <b>{t(`tour.field.${u.field}`)}</b>
      {': '}
      {u.field === 'document' ? <span>{t('tour.newDocument')}: {to}</span> : from ? <span><s>{from}</s> → {to}</span> : <span>{to}</span>}
      <small>
        {u.evidence_url && <> · {t('tour.from')} <a href={u.evidence_url} target="_blank" rel="noopener noreferrer" className="external">{srcHost}</a></>}
        {' · '}{fmtRelative(u.created_at, lang)}
      </small>
    </>
  );
}
