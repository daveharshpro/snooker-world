import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Countdown } from '@/components/Countdown';
import { placeLabel } from '@/components/RegistrationCard';
import { googleCalendarUrl } from '@/lib/calendar';
import { addDays, dayDiff, istDay, monthOf, weekday, type CalTournament, type CalWindow, type Day, type PlayDay } from '@/lib/cal';
import { fmtDateRange, fmtMoney } from '@/lib/format';
import { langInfo, type Lang, type T } from '@/lib/i18n';

/* ------------------------------------------------------------------ helpers */

type Kind = 'close' | 'open' | 'cutoff' | 'draw' | 'start' | 'play' | 'final';
/** What matters most to a player comes first on a day. */
const RANK: Record<Kind, number> = { close: 0, open: 1, cutoff: 2, draw: 3, start: 4, play: 5, final: 6 };

const ICON: Record<Kind, ReactNode> = {
  close: <path d="M5 21V4h11l-2 4 2 4H5" />,
  open: <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 7.7-1.5" /></>,
  cutoff: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2" /><path d="M14 10h4M14 14h4M6 16c.7-1.3 1.7-2 3-2s2.3.7 3 2" /></>,
  draw: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>,
  start: <path d="M8 5v14l11-7z" />,
  play: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2.5" /></>,
  final: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 5h3v1.5A3.5 3.5 0 0 1 16.6 10M7 5H4v1.5A3.5 3.5 0 0 0 7.4 10" /></>,
};
export function Icon({ k }: { k: Kind }) {
  return (
    <svg className={`cal-ic is-${k}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON[k]}</svg>
  );
}

const plain = (d: Day) => new Date(`${d}T00:00:00Z`);
export const fmtDay = (d: Day, lang: Lang, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  new Intl.DateTimeFormat(langInfo(lang).intl, { ...o, timeZone: 'UTC' }).format(plain(d));
export const fmtMonth = (m: string, lang: Lang, month: 'long' | 'short' = 'long') => fmtDay(`${m}-01`, lang, { month, year: 'numeric' });
const fmtTime = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(langInfo(lang).intl, { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date(iso)) + ' IST';
/** Short weekday names, Monday first. 2024-01-01 was a Monday. */
export const weekdayNames = (lang: Lang, weekdayLen: 'short' | 'narrow' = 'short') =>
  Array.from({ length: 7 }, (_, i) => fmtDay(addDays('2024-01-01', i), lang, { weekday: weekdayLen }));

const hrefOf = (x: CalTournament, lang: Lang) =>
  x.slug ? `/${lang}/tournaments/${x.slug}` : x.liveSlug ? `/${lang}/live/${x.liveSlug}` : `/${lang}/registration`;
const placeOf = (x: CalTournament, lang: Lang) =>
  placeLabel({ region: x.region, state_code: x.stateCode, country_code: x.countryCode, city: x.city }, lang);
const ageText = (w: CalWindow, t: T) =>
  w.ageMin && w.ageMax ? `${w.ageMin}–${w.ageMax}` : w.ageMax ? t('tour.ageUnder', { n: w.ageMax }) : w.ageMin ? t('tour.ageOver', { n: w.ageMin }) : null;
const roundsText = (p: PlayDay, t: T) =>
  p.rounds.map((r) => `${r.name || t('cal.k.play')} · ${r.n === 1 ? t('cal.match1') : t('cal.matches', { n: r.n })}`).join(', ');

function TierChip({ x, t }: { x: CalTournament; t: T }) {
  return <span className={`chip cal-tier tier-${x.tier}`}>{t(`reg.tier.${x.tier}`)}</span>;
}

/* ------------------------------------------------------------- spans/grid */

interface Span { key: string; kind: 'entry' | 'event'; from: Day; to: Day; x: CalTournament; w?: CalWindow }

function spansOf(items: CalTournament[]): Span[] {
  const out: Span[] = [];
  for (const x of items) {
    for (const w of x.windows) if (w.from && w.to) out.push({ key: `w-${w.id}`, kind: 'entry', from: w.from, to: w.to, x, w });
    if (x.startsOn) out.push({ key: `e-${x.key}`, kind: 'event', from: x.startsOn, to: x.endsOn && x.endsOn > x.startsOn ? x.endsOn : x.startsOn, x });
  }
  return out;
}

/** Enough for a busy week; past this, a day says how many more it has. */
const MAX_LANES = 10;

/**
 * Entry windows take the top lanes, nearest deadline first (so the lane order stays the same from
 * week to week), then tournaments by start date. Overflow past MAX_LANES is counted per day.
 */
function layoutWeek(week: Day[], spans: Span[]) {
  const ws = week[0], we = week[6];
  const here = spans.filter((s) => s.from <= we && s.to >= ws).sort((a, b) =>
    (a.kind === b.kind ? 0 : a.kind === 'entry' ? -1 : 1)
    || (a.kind === 'entry' ? a.to.localeCompare(b.to) || a.from.localeCompare(b.from) : a.from.localeCompare(b.from) || b.to.localeCompare(a.to))
    || a.key.localeCompare(b.key));
  const lanes: boolean[][] = [];
  const hidden = Array<number>(7).fill(0);
  const segs: { s: Span; c0: number; c1: number; lane: number }[] = [];
  // Tournaments never share a lane with entry windows: they start below the last entry lane.
  let floor = -1;
  for (const s of here) {
    if (s.kind === 'event' && floor < 0) floor = lanes.length;
    const c0 = s.from < ws ? 0 : dayDiff(ws, s.from);
    const c1 = s.to > we ? 6 : dayDiff(ws, s.to);
    let lane = lanes.findIndex((l, i) => i >= Math.max(0, floor) && l.slice(c0, c1 + 1).every((v) => !v));
    if (lane === -1) { lane = lanes.length; lanes.push(Array<boolean>(7).fill(false)); }
    for (let c = c0; c <= c1; c++) lanes[lane][c] = true;
    if (lane >= MAX_LANES) { for (let c = c0; c <= c1; c++) hidden[c]++; continue; }
    segs.push({ s, c0, c1, lane });
  }
  return { segs, hidden, lanes: Math.max(1, Math.min(lanes.length, MAX_LANES)) };
}

/* ------------------------------------------------------------------ agenda */

export interface AgendaItem { kind: Kind; x: CalTournament; w?: CalWindow; p?: PlayDay }

/** Every key date between `from` and `to`, grouped by day, most important first. */
export function agendaDays(items: CalTournament[], from: Day, to: Day): Map<Day, AgendaItem[]> {
  const map = new Map<Day, AgendaItem[]>();
  const add = (d: Day | null, it: AgendaItem) => {
    if (!d || d < from || d > to) return;
    map.set(d, [...(map.get(d) ?? []), it]);
  };
  for (const x of items) {
    for (const w of x.windows) {
      if (w.closesAt) add(istDay(w.closesAt), { kind: 'close', x, w });
      if (w.opensAt) add(istDay(w.opensAt), { kind: 'open', x, w });
      if (w.ageCutoff) add(w.ageCutoff, { kind: 'cutoff', x, w });
    }
    add(x.drawOn, { kind: 'draw', x });
    add(x.startsOn, { kind: 'start', x });
    for (const p of x.play) add(p.day, { kind: 'play', x, p });
    if (x.endsOn && x.startsOn && x.endsOn > x.startsOn) add(x.endsOn, { kind: 'final', x });
  }
  for (const list of map.values()) list.sort((a, b) => RANK[a.kind] - RANK[b.kind] || a.x.name.localeCompare(b.x.name));
  return new Map([...map.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

/* -------------------------------------------------------------- month grid */

export function MonthGrid({ weeks, month, items, agenda, now, t, lang }: {
  weeks: Day[][]; month: string; items: CalTournament[]; agenda: Map<Day, AgendaItem[]>; now: Day; t: T; lang: Lang;
}) {
  const spans = spansOf(items);
  // Day markers come from the same key dates as the list, so the two always agree.
  const marks = new Map<Day, Set<Kind>>();
  for (const x of items) {
    const add = (d: Day | null, k: Kind) => { if (d) marks.set(d, (marks.get(d) ?? new Set<Kind>()).add(k)); };
    for (const w of x.windows) { if (w.closesAt) add(istDay(w.closesAt), 'close'); if (w.opensAt) add(istDay(w.opensAt), 'open'); if (w.ageCutoff) add(w.ageCutoff, 'cutoff'); }
    add(x.drawOn, 'draw');
    for (const p of x.play) add(p.day, 'play');
  }
  const names = weekdayNames(lang);
  return (
    <div className="cal-month" role="presentation">
      <div className="cal-wdays" aria-hidden="true">
        {names.map((n, i) => <span key={n} className={i >= 5 ? 'is-weekend' : undefined}>{n}</span>)}
      </div>
      {weeks.map((week) => {
        const { segs, hidden, lanes } = layoutWeek(week, spans);
        return (
          <div key={week[0]} className="cal-week" style={{ '--lanes': lanes, ...(hidden.some(Boolean) ? {} : { '--more-h': '0px' }) } as CSSProperties}>
            {week.map((d, i) => {
              const ks = [...(marks.get(d) ?? [])].sort((a, b) => RANK[a] - RANK[b]);
              const list = agenda.get(d);
              const cls = [monthOf(d) !== month && 'is-out', d === now && 'is-today', d < now && 'is-past', i >= 5 && 'is-weekend', ks.includes('close') && 'has-close'].filter(Boolean).join(' ');
              const label = `${fmtDay(d, lang, { weekday: 'long', day: 'numeric', month: 'long' })}${list ? `: ${list.map((it) => `${kindLabel(it.kind, t)} – ${it.x.name}`).join('; ')}` : ''}`;
              return (
                <div key={d} className={`cal-cell ${cls}`} style={{ gridColumn: i + 1 }}>
                  <div className="cal-num">
                    {list
                      ? <a href={`#d-${d}`} aria-label={label}>{Number(d.slice(8))}</a>
                      : <span aria-label={label}>{Number(d.slice(8))}</span>}
                    {d === now && <span className="cal-todaytag">{t('cal.today')}</span>}
                    {ks.length > 0 && <span className="cal-marks">{ks.slice(0, 3).map((k) => <Icon key={k} k={k} />)}</span>}
                  </div>
                </div>
              );
            })}
            {segs.map(({ s, c0, c1, lane }) => {
              const contL = s.from < week[0], contR = s.to > week[6];
              const ends = !contR && s.kind === 'entry';
              const startsHere = !contL;
              const w = s.w;
              const cls = ['cal-span', `is-${s.kind}`,
                w && `st-${w.status}`, s.kind === 'event' && `ev-${s.x.eventStatus}`, s.kind === 'event' && `tier-${s.x.tier}`,
                contL && 'cont-l', contR && 'cont-r', ends && 'ends',
                w && startsHere && !w.opensKnown && s.from < s.to && 'is-listed', w && startsHere && w.opensKnown && 'opens'].filter(Boolean).join(' ');
              const when = s.kind === 'entry' && w
                ? `${t('cal.k.window')}: ${fmtDay(s.from, lang)} – ${w.closesAt ? `${fmtDay(s.to, lang)}, ${fmtTime(w.closesAt, lang)}` : fmtDay(s.to, lang)}`
                : `${t('cal.k.event')}: ${fmtDateRange(s.from, s.to, lang)}`;
              return (
                <Link key={`${s.key}-${week[0]}`} href={hrefOf(s.x, lang)} className={cls} data-k={s.key}
                  style={{ gridColumn: `${c0 + 1} / ${c1 + 2}`, gridRow: lane + 2 }} title={`${s.x.name}\n${when}`}
                  aria-label={`${s.x.name}. ${when}`}>
                  {w?.opensKnown && startsHere && <Icon k="open" />}
                  <span className="cal-span-t">{s.x.name}{w?.label ? ` · ${w.label}` : ''}</span>
                  {w && !ends && c1 - c0 >= 2 && <span className="cal-span-d">{t('cal.closes', { date: fmtDay(s.to, lang) })} →</span>}
                  {ends && w?.closesAt && c1 - c0 >= 1 && <span className="cal-span-d">{fmtTime(w.closesAt, lang)}</span>}
                  {ends && <span className="cal-flag"><Icon k="close" /></span>}
                </Link>
              );
            })}
            {hidden.map((n, i) => n > 0 && (
              <a key={`more-${i}`} className="cal-more" href={agenda.get(week[i]) ? `#d-${week[i]}` : '#cal-agenda'}
                style={{ gridColumn: i + 1, gridRow: lanes + 2 }}>{t('cal.more', { n })}</a>
            ))}
          </div>
        );
      })}
    </div>
  );
}

const kindLabel = (k: Kind, t: T) => (k === 'draw' ? t('tour.stage.draw') : k === 'start' ? t('cal.starts') : k === 'final' ? t('cal.final') : t(`cal.k.${k}`));

/* ----------------------------------------------------------------- timeline */

export function Timeline({ from, to, items, now, t, lang }: { from: Day; to: Day; items: CalTournament[]; now: Day; t: T; lang: Lang }) {
  const days = dayDiff(from, to) + 1;
  const col = (d: Day) => Math.min(days, Math.max(1, dayDiff(from, d) + 1));
  const inRange = (a: Day, b: Day) => a <= to && b >= from;
  const rows = items
    .map((x) => {
      const wins = x.windows.filter((w) => w.from && w.to && inRange(w.from, w.to));
      const ev = x.startsOn && inRange(x.startsOn, x.endsOn ?? x.startsOn);
      const first = [...wins.map((w) => w.from!), ...(ev ? [x.startsOn!] : [])].sort()[0];
      // Entry windows still to close come first (nearest deadline on top), then everything else by date.
      const open = wins.filter((w) => w.status !== 'closed').map((w) => w.to!).sort()[0];
      return { x, wins, ev, first, open };
    })
    .filter((r) => r.first)
    .sort((a, b) => Number(!a.open) - Number(!b.open) || (a.open && b.open ? a.open.localeCompare(b.open) : 0)
      || a.first!.localeCompare(b.first!) || a.x.name.localeCompare(b.x.name));
  // Month labels and Monday ticks for the header.
  const months: { m: string; c0: number; c1: number }[] = [];
  const mondays: Day[] = [];
  for (let i = 0; i < days; i++) {
    const d = addDays(from, i);
    const m = monthOf(d);
    if (months.at(-1)?.m === m) months.at(-1)!.c1 = i + 1; else months.push({ m, c0: i + 1, c1: i + 1 });
    if (weekday(d) === 0) mondays.push(d);
  }
  const todayCol = now >= from && now <= to ? col(now) : null;
  const track = { '--days': days } as CSSProperties;
  return (
    <div className="cal-tl-scroll">
      <div className="cal-tl" role="table" aria-label={t('cal.timeline')}>
        <div className="cal-tl-row cal-tl-head" role="row">
          <span className="cal-tl-name" role="columnheader">{t('cal.tournament')}</span>
          <div className="cal-tl-track" style={track} role="columnheader">
            {months.map((m) => <span key={m.m} className="cal-tl-month" style={{ gridColumn: `${m.c0} / ${m.c1 + 1}`, gridRow: 1 }}>{fmtMonth(m.m, lang, 'short')}</span>)}
            {mondays.map((d) => <span key={d} className="cal-tl-tick" style={{ gridColumn: col(d), gridRow: 2 }}>{Number(d.slice(8))}</span>)}
            {todayCol && <span className="cal-tl-now" style={{ gridColumn: todayCol, gridRow: '1 / -1' }} />}
          </div>
        </div>
        {rows.length === 0 && <p className="cal-tl-empty">{t('cal.empty', { month: `${fmtMonth(monthOf(from), lang)} – ${fmtMonth(monthOf(to), lang)}` })}</p>}
        {rows.map(({ x, wins, ev }) => {
          const place = placeOf(x, lang);
          return (
            <div key={x.key} className="cal-tl-row" role="row">
              <Link role="rowheader" className="cal-tl-name" href={hrefOf(x, lang)} data-k={`t-${x.key}`}>
                <span className="cal-tl-n">{x.name}</span>
                <small><span className={`cal-dot tier-${x.tier}`} aria-hidden="true" />{t(`reg.tier.${x.tier}`)}{place ? ` · ${place}` : ''}</small>
              </Link>
              <div className="cal-tl-track" style={track} role="cell">
                {wins.map((w) => (
                  <span key={w.id} className={`cal-tl-bar is-entry st-${w.status}${w.opensKnown ? '' : ' is-listed'}${w.from! < from ? ' cont-l' : ''}`} data-k={`t-${x.key}`}
                    style={{ gridColumn: `${col(w.from!)} / ${col(w.to!) + 1}`, gridRow: 1 }}
                    title={`${t('cal.k.window')}: ${fmtDay(w.from!, lang)} – ${fmtDay(w.to!, lang)}`}>
                    <span className="sr-only">{t('cal.k.window')}: {fmtDay(w.from!, lang)} – {fmtDay(w.to!, lang)}</span>
                    {w.to! <= to && <span className="cal-flag"><Icon k="close" /></span>}
                  </span>
                ))}
                {ev && (
                  <span className={`cal-tl-bar is-event ev-${x.eventStatus} tier-${x.tier}`} data-k={`t-${x.key}`}
                    style={{ gridColumn: `${col(x.startsOn!)} / ${col(x.endsOn ?? x.startsOn!) + 1}`, gridRow: 2 }}
                    title={`${t('cal.k.event')}: ${fmtDateRange(x.startsOn, x.endsOn, lang)}`}>
                    <span className="sr-only">{t('cal.k.event')}: {fmtDateRange(x.startsOn, x.endsOn, lang)}</span>
                  </span>
                )}
                {todayCol && <span className="cal-tl-now" style={{ gridColumn: todayCol, gridRow: '1 / -1' }} />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ agenda */

export function Agenda({ days, now, title, siteUrl, t, lang, showToday }: {
  days: Map<Day, AgendaItem[]>; now: Day; title: string; siteUrl: string; t: T; lang: Lang; showToday: boolean;
}) {
  const list = [...days.entries()];
  if (showToday && !days.has(now)) list.push([now, []]);
  list.sort(([a], [b]) => a.localeCompare(b));
  return (
    <section className="cal-agenda" id="cal-agenda" aria-labelledby="cal-agenda-h">
      <h2 id="cal-agenda-h">{title}</h2>
      {list.length === 0 ? <p className="empty">{t('cal.emptyList')}</p> : (
        <ol className="cal-days">
          {list.map(([d, items]) => (
            <li key={d} id={`d-${d}`} className={`cal-day${d === now ? ' is-today' : d < now ? ' is-past' : ''}`}>
              <div className="cal-date">
                <span className="cal-date-n">{Number(d.slice(8))}</span>
                <span className="cal-date-w">{fmtDay(d, lang, { weekday: 'short' })}</span>
                <span className="cal-date-m">{fmtDay(d, lang, { month: 'short' })}</span>
                {d === now && <span className="cal-todaytag">{t('cal.today')}</span>}
              </div>
              {items.length === 0 ? <p className="cal-none">{t('cal.nothingToday')}</p> : (
                <ul className="cal-items">
                  {items.map((it, i) => <AgendaRow key={`${it.kind}-${it.x.key}-${it.w?.id ?? i}`} it={it} siteUrl={siteUrl} t={t} lang={lang} />)}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function AgendaRow({ it, siteUrl, t, lang }: { it: AgendaItem; siteUrl: string; t: T; lang: Lang }) {
  const { kind, x, w, p } = it;
  const place = placeOf(x, lang);
  let detail: ReactNode = null;
  let actions: ReactNode = null;
  switch (kind) {
    case 'close':
      detail = <>{fmtTime(w!.closesAt!, lang)}{w!.fee != null && fmtMoney(w!.fee, w!.feeCurrency, lang) ? ` · ${t('reg.fee')} ${fmtMoney(w!.fee, w!.feeCurrency, lang)}` : ''}</>;
      if (w!.status !== 'closed') {
        actions = (
          <>
            {w!.registerUrl && <a className="btn btn-primary cal-btn" href={w!.registerUrl} target="_blank" rel="noopener">{t('cal.enter')}</a>}
            <a className="btn btn-ghost cal-btn" href={`/api/ics/${w!.id}?lang=${lang}`} title={t('reg.icsFile')}>{t('reg.addCalendar')}</a>
            <a className="btn btn-ghost cal-btn" target="_blank" rel="noopener" href={googleCalendarUrl({
              uid: w!.id, title: `${t('reg.deadline')}: ${x.name}`, closesAt: new Date(w!.closesAt!),
              description: t('reg.deadline'), url: `${siteUrl}${hrefOf(x, lang)}`,
            })}>{t('reg.googleCalendar')}</a>
          </>
        );
      }
      break;
    case 'open': detail = fmtTime(w!.opensAt!, lang); break;
    case 'cutoff': detail = ageText(w!, t); break;
    case 'start': {
      const tba = !x.windows.some((v) => v.closesAt) && x.slug && x.startsOn && x.startsOn > istDay(new Date());
      detail = <>{fmtDateRange(x.startsOn, x.endsOn, lang)}{tba ? <span className="cal-tba"> · {t('cal.entriesTba')}</span> : null}</>;
      break;
    }
    case 'play': detail = roundsText(p!, t); break;
    default: break;
  }
  const label = kindLabel(kind, t);
  const status = x.eventStatus === 'postponed' || x.eventStatus === 'cancelled' ? t(`tour.statusWord.${x.eventStatus}`) : null;
  return (
    <li className={`cal-item is-${kind}${w?.status === 'closed' && kind === 'close' ? ' is-done' : ''}`} data-k={w ? `w-${w.id}` : `e-${x.key}`}>
      <span className="cal-item-ic"><Icon k={kind} /></span>
      <div className="cal-item-body">
        <p className="cal-item-kind"><strong>{label}</strong>{detail ? <> · <span>{detail}</span></> : null}</p>
        <Link className="cal-item-title" href={kind === 'play' && x.liveSlug ? `/${lang}/live/${x.liveSlug}` : hrefOf(x, lang)}>
          {x.name}{w?.label ? <span className="muted"> · {w.label}</span> : null}
        </Link>
        <p className="cal-item-meta">
          <TierChip x={x} t={t} />
          {status && <span className="chip closing_soon">{status}</span>}
          {place && <span>{place}</span>}
        </p>
      </div>
      {actions && <div className="cal-item-act">{actions}</div>}
    </li>
  );
}

/* --------------------------------------------------------- open-now strip */

export interface SpotItem { x: CalTournament; w: CalWindow }

export function Spotlight({ list, now, t, lang }: { list: SpotItem[]; now: Day; t: T; lang: Lang }) {
  return (
    <section className="cal-spot" aria-labelledby="cal-spot-h">
      <div className="cal-spot-head">
        <h2 id="cal-spot-h"><span className="cal-live" aria-hidden="true" />{t('cal.openNow')}</h2>
        <p className="muted">{t('cal.openNowSub')}</p>
      </div>
      {list.length === 0 ? <p className="empty">{t('cal.openNowEmpty')}</p> : (
        <ol className="cal-spots">
          {list.map(({ x, w }) => <SpotCard key={w.id} x={x} w={w} now={now} t={t} lang={lang} />)}
        </ol>
      )}
    </section>
  );
}

function SpotCard({ x, w, now, t, lang }: SpotItem & { now: Day; t: T; lang: Lang }) {
  const upcoming = w.status === 'upcoming';
  const total = w.from && w.to ? Math.max(1, dayDiff(w.from, w.to)) : 1;
  const done = w.from ? Math.min(total, Math.max(0, dayDiff(w.from, now))) : 0;
  const left = w.to ? dayDiff(now, w.to) : null;
  const place = placeOf(x, lang);
  const fee = w.fee != null ? fmtMoney(w.fee, w.feeCurrency, lang) : null;
  const target = upcoming ? w.opensAt : w.closesAt;
  return (
    <li className={`cal-card st-${w.status}`} data-k={`w-${w.id}`}>
      <div className="cal-card-top">
        <TierChip x={x} t={t} />
        <span className={`chip ${w.status}`}>{t(`status.${w.status}`)}</span>
      </div>
      <Link className="cal-card-name" href={hrefOf(x, lang)}>{x.name}</Link>
      {w.label && <p className="cal-card-label">{w.label}</p>}
      {target && (
        <div className="cal-card-cd">
          <span>{upcoming ? t('cal.opensIn') : t('reg.closesIn')}</span>
          <strong className="countdown"><Countdown to={target} units={{ d: t('cd.d'), h: t('cd.h'), m: t('cd.m') }} closedLabel={upcoming ? t('status.open') : t('reg.deadlinePassed')} /></strong>
        </div>
      )}
      {w.from && w.to && (
        <div className={`cal-meter${w.opensKnown ? '' : ' is-listed'}${left != null && left <= 3 ? ' is-urgent' : ''}`}
          style={{ '--p': upcoming ? 0 : done / total } as CSSProperties}>
          <div className="cal-meter-track" role="img"
            aria-label={`${t('cal.k.window')}: ${fmtDay(w.from, lang)} – ${fmtDay(w.to, lang)}`}>
            <span className="cal-meter-fill" /><span className="cal-meter-dot" />
          </div>
          <div className="cal-meter-ends">
            <span title={w.opensKnown ? undefined : t('cal.listedHelp')}>
              {w.opensKnown ? (upcoming ? t('cal.opens', { date: fmtDay(w.from, lang) }) : t('cal.opened', { date: fmtDay(w.from, lang) }))
                : <>{t('cal.listed', { date: fmtDay(w.from, lang) })} <abbr title={t('cal.listedHelp')} className="cal-info">i</abbr></>}
            </span>
            <span>{t('cal.closes', { date: `${fmtDay(w.to, lang)}, ${fmtTime(w.closesAt!, lang)}` })}</span>
          </div>
        </div>
      )}
      <p className="cal-card-meta">
        {x.startsOn && <span><Icon k="start" />{t('cal.plays', { dates: fmtDateRange(x.startsOn, x.endsOn, lang)! })}</span>}
        {place && <span>{place}</span>}
        {fee && <span>{t('reg.fee')}: {fee}</span>}
        {ageText(w, t) && <span>{ageText(w, t)}</span>}
      </p>
      <div className="cal-card-act">
        {w.registerUrl && !upcoming
          ? <a className="btn btn-primary cal-btn" href={w.registerUrl} target="_blank" rel="noopener">{t('cal.enter')}</a>
          : <Link className="btn btn-ghost cal-btn" href={hrefOf(x, lang)}>{t('cal.details')}</Link>}
        {w.closesAt && <a className="btn btn-ghost cal-btn" href={`/api/ics/${w.id}?lang=${lang}`}>{t('reg.addCalendar')}</a>}
      </div>
    </li>
  );
}

/* --------------------------------------------------------------------- key */

export function Legend({ t }: { t: T }) {
  return (
    <details className="cal-key" open>
      <summary>{t('cal.key')}</summary>
      <ul>
        <li><span className="cal-sw is-window" />{t('cal.k.window')}</li>
        <li><span className="cal-sw is-listed" />{t('cal.k.listed')}</li>
        <li><span className="cal-sw is-upcoming" />{t('cal.k.upcoming')}</li>
        <li><span className="cal-sw is-closed" />{t('cal.k.closed')}</li>
        <li><span className="cal-sw is-event" />{t('cal.k.event')}</li>
        {(['close', 'open', 'cutoff', 'draw', 'play'] as Kind[]).map((k) => <li key={k}><Icon k={k} />{kindLabel(k, t)}</li>)}
      </ul>
    </details>
  );
}
