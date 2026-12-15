/** Renders lesson content blocks. Server component; the figures and labs bring their own client parts. */
import { Fragment, type ReactNode } from 'react';
import type { Block, LearnUI } from '@/lib/learn/types';
import { FIGURES } from './figures';
import { AimLab, BreakBuilder, SnookersCalc, SpinLab } from './labs';
import { FigureFrame } from './client';

/** Text with **bold** spans. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return <>{parts.map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>))}</>;
}

const ICONS: Record<string, ReactNode> = {
  rule: <path d="M6 4h9l3 3v13H6zM9 10h6M9 14h6M9 18h3" />,
  tip: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />,
  mistake: <path d="M12 3l9.5 17h-19zM12 10v4M12 17.5v.01" />,
  pro: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" />,
  remember: <path d="M7 3h10v18l-5-4-5 4z" />,
};
export const CalloutIcon = ({ kind }: { kind: string }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[kind]}</svg>
);

// Client components must be named one by one here: a server file can't index into a client module's object.
const LABS = { aim: AimLab, spin: SpinLab, break: BreakBuilder, snookers: SnookersCalc };

export function Blocks({ blocks, ui }: { blocks: Block[]; ui: LearnUI }) {
  const labLabels = { pause: ui.pause, play: ui.play, replay: ui.replay };
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'p':
            return <p key={i}><Rich text={b.text} /></p>;
          case 'list': {
            const L = b.ordered ? 'ol' : 'ul';
            return <L key={i} className={`ln-list${b.ordered ? ' is-ordered' : ''}`}>{b.items.map((t, j) => <li key={j}><Rich text={t} /></li>)}</L>;
          }
          case 'steps':
            return (
              <ol key={i} className="ln-steps">
                {b.items.map((s, j) => (
                  <li key={j}><span className="ln-step-n" aria-hidden="true">{j + 1}</span><div><b>{s.title}</b><p><Rich text={s.text} /></p></div></li>
                ))}
              </ol>
            );
          case 'callout':
            return (
              <aside key={i} className={`ln-callout is-${b.kind}`}>
                <CalloutIcon kind={b.kind} />
                <div><p className="ln-callout-kind">{b.title ?? ui.callout[b.kind]}</p><p><Rich text={b.text} /></p></div>
              </aside>
            );
          case 'figure': {
            const f = FIGURES[b.id];
            if (!f) return null;
            return (
              <FigureFrame key={i} animated={f.animated} wide={b.wide} labels={labLabels} caption={<Rich text={b.caption} />}><f.C /></FigureFrame>
            );
          }
          case 'lab': {
            const Lab = LABS[b.id];
            return (
              <section key={i} className="ln-labwrap" aria-label={ui.labs[b.id].title}>
                <p className="ln-labwrap-head"><span className="chip">{ui.labsTitle}</span> <b>{ui.labs[b.id].title}</b> <span>{ui.labs[b.id].text}</span></p>
                <Lab />
              </section>
            );
          }
          case 'table':
            return (
              <div key={i} className="ln-table">
                <table className="plain">
                  {b.caption && <caption>{b.caption}</caption>}
                  <thead><tr>{b.head.map((h, j) => <th key={j} scope="col">{h}</th>)}</tr></thead>
                  <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => (k === 0 ? <th key={k} scope="row"><Rich text={c} /></th> : <td key={k}><Rich text={c} /></td>))}</tr>)}</tbody>
                </table>
              </div>
            );
          case 'compare':
            return (
              <div key={i} className="ln-compare">
                <div className="is-good">
                  <p className="ln-compare-h"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>{b.goodTitle ?? ui.doTitle}</p>
                  <ul>{b.good.map((t, j) => <li key={j}><Rich text={t} /></li>)}</ul>
                </div>
                <div className="is-bad">
                  <p className="ln-compare-h"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>{b.badTitle ?? ui.dontTitle}</p>
                  <ul>{b.bad.map((t, j) => <li key={j}><Rich text={t} /></li>)}</ul>
                </div>
              </div>
            );
          case 'stats':
            return (
              <dl key={i} className="ln-stats">
                {b.items.map((s, j) => <div key={j}><dt>{s.label}</dt><dd className="tabular">{s.value}</dd></div>)}
              </dl>
            );
          case 'glossary':
            return (
              <dl key={i} className="ln-glossary" id="glossary-list">
                {b.terms.map((t) => (
                  <div key={t.term} id={`term-${t.term.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}><dt>{t.term}</dt><dd><Rich text={t.def} /></dd></div>
                ))}
              </dl>
            );
        }
      })}
    </>
  );
}
