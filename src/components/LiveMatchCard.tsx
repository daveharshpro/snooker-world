import Link from 'next/link';
import type { LiveMatch } from '@/lib/live/query';

export interface MatchLabels {
  live: string; onBreak: string; finished: string; walkover: string; scheduled: string; estimated: string;
  bestOf: (n: number) => string; table: (n: string) => string; frames: string; frame: (n: number) => string;
  breaks: string; tbd: string; details: string; watch: string; won: string;
}

/** One match as a scorecard: players, frames won, status, and the frame-by-frame scores when published. */
export function LiveMatchCard({ m, labels, time, showEvent, lang }: {
  m: LiveMatch; labels: MatchLabels; time: (d: Date) => string; showEvent?: boolean; lang: string;
}) {
  const live = m.status === 'live' || m.status === 'on_break';
  const done = m.status === 'finished' || m.status === 'walkover';
  const hasScore = m.score1 !== null && m.score2 !== null && (live || done || (m.score1 ?? 0) + (m.score2 ?? 0) > 0);
  const statusLabel = m.status === 'live' ? labels.live : m.status === 'on_break' ? labels.onBreak
    : m.status === 'finished' ? labels.finished : m.status === 'walkover' ? labels.walkover : labels.scheduled;
  const when = live ? null : done ? (m.ended_at ? time(m.ended_at) : null) : m.scheduled_at ? time(m.scheduled_at) + (m.estimated ? ` (${labels.estimated})` : '') : null;
  const frames = m.frames ?? [];
  const side = (n: 1 | 2) => {
    const name = n === 1 ? m.p1_name : m.p2_name;
    const country = n === 1 ? m.p1_country : m.p2_country;
    const score = n === 1 ? m.score1 : m.score2;
    const won = m.winner === n;
    return (
      <div className={`lm-player${won ? ' won' : ''}${m.winner && !won ? ' lost' : ''}`}>
        <span className="lm-name">{name ?? labels.tbd}{country && <small> · {country}</small>}</span>
        {hasScore && <span className="lm-score" aria-label={`${name ?? labels.tbd}: ${score}`}>{score}</span>}
      </div>
    );
  };
  return (
    <article className={`lm-card${live ? ' is-live' : ''}`}>
      <header className="lm-head">
        <span className={`chip lm-${m.status}`}>{live && <span className="live-dot" aria-hidden="true" />}{statusLabel}</span>
        <span className="lm-meta">
          {showEvent && <><Link href={`/${lang}/live/${m.event_slug}`}>{m.event_name}</Link> · </>}
          {[m.round_name, m.best_of ? labels.bestOf(m.best_of) : null, m.table_no ? labels.table(m.table_no) : null].filter(Boolean).join(' · ')}
        </span>
      </header>
      {side(1)}
      {side(2)}
      {(when || m.session || m.note) && <p className="lm-when">{[when, m.session, m.note].filter(Boolean).join(' · ')}</p>}
      {frames.length > 0 && (
        <details className="lm-frames" open={live}>
          <summary>{labels.frames} ({frames.length})</summary>
          <div className="lm-frames-scroll">
            <table>
              <thead><tr><th scope="col"><span className="sr-only">{labels.frames}</span></th>{frames.map((_, i) => <th key={i} scope="col">{i + 1}</th>)}</tr></thead>
              <tbody>
                {([1, 2] as const).map((n) => (
                  <tr key={n}>
                    <th scope="row">{(n === 1 ? m.p1_name : m.p2_name)?.split(' ').slice(-1)[0] ?? labels.tbd}</th>
                    {frames.map((f, i) => {
                      const pts = n === 1 ? f.p1 : f.p2; const other = n === 1 ? f.p2 : f.p1;
                      const br = (n === 1 ? f.breaks1 : f.breaks2) ?? [];
                      return <td key={i} className={pts > other ? 'w' : undefined} title={br.length ? `${labels.breaks}: ${br.join(', ')}` : undefined}>{pts}{br.length > 0 && <sup>{Math.max(...br)}</sup>}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {(m.live_url || m.video_url) && (
        <p className="lm-links">
          {m.live_url && <a href={m.live_url} target="_blank" rel="noopener">{labels.details} ↗</a>}
          {m.video_url && <a href={m.video_url} target="_blank" rel="noopener">{labels.watch} ↗</a>}
        </p>
      )}
    </article>
  );
}
