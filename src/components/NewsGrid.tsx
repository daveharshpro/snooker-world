'use client';

import { useEffect, useRef, useState } from 'react';

/** Everything is formatted on the server, so server and browser render the same text. */
export interface NewsTile {
  id: string;
  title: string;
  summary: string | null;
  image: string | null;
  url: string;
  category: string;
  categoryLabel: string;
  region: string;
  regionLabel: string;
  source: string;
  language: string;
  ago: string | null;
  published: string;
  readLabel: string;
  shareUrl: string;
  /** Shown on trending tiles, e.g. "#1 · 10 reports". */
  badge?: string;
  /** Other reports of the same story; otherwise the popup suggests the same category. */
  related?: NewsTile[];
}

interface Labels { close: string; noSummary: string; related: string; share: string; originalLanguage: string | null }

function Picture({ src, category, eager }: { src: string | null; category: string; eager?: boolean }) {
  // The coloured backdrop shows through when there is no image or it fails to load.
  return (
    <span className={`news-pic ${category}`} aria-hidden="true">
      <span className="ball" />
      {src && <img src={src} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" />}
    </span>
  );
}

/** News tiles; choosing one opens its details in a popup. */
export function NewsGrid({ items, labels, featureFirst }: { items: NewsTile[]; labels: Labels; featureFirst: boolean }) {
  const [open, setOpen] = useState<NewsTile | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d || !open) return;
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }, [open]);

  const close = () => dialog.current?.close();
  const related = !open ? [] : open.related?.slice(0, 5)
    ?? items.filter((i) => i.id !== open.id && i.category === open.category).slice(0, 3);

  return (
    <>
      <ul className="news-grid">
        {items.map((n, i) => {
          const feature = featureFirst && i === 0;
          return (
            <li key={n.id} className={feature ? 'news-tile feature' : 'news-tile'}>
              {/* A real link, so it still works without JavaScript or with "open in new tab". */}
              <a href={n.url} target="_blank" rel="noopener noreferrer" aria-haspopup="dialog"
                 onClick={(e) => {
                   if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                   e.preventDefault();
                   setOpen(n);
                 }}>
                <Picture src={n.image} category={n.category} eager={i < 3} />
                <span className="news-body">
                  <span className="news-chips">
                    {n.badge && <span className="chip trend">{n.badge}</span>}
                    <span className={`chip cat-${n.category}`}>{n.categoryLabel}</span>
                    {n.region === 'india' && <span className="chip india">{n.regionLabel}</span>}
                  </span>
                  <span className="news-title" role="heading" aria-level={2} lang={n.language}>{n.title}</span>
                  {feature && n.summary && <span className="news-excerpt" lang={n.language}>{n.summary}</span>}
                  <span className="news-meta"><b>{n.source}</b>{n.ago && <> · {n.ago}</>}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>

      <dialog ref={dialog} className="news-modal" aria-labelledby="news-modal-title" onClose={() => setOpen(null)}
              onClick={(e) => { if (e.target === e.currentTarget) close(); /* click on the backdrop */ }}>
        {open && (
          <article key={open.id}>
            <button type="button" className="news-close" onClick={close} aria-label={labels.close}>✕</button>
            <Picture src={open.image} category={open.category} eager />
            <div className="news-modal-body">
              <p className="news-chips">
                <span className={`chip cat-${open.category}`}>{open.categoryLabel}</span>
                <span className={`chip ${open.region}`}>{open.regionLabel}</span>
              </p>
              <h2 id="news-modal-title" lang={open.language}>{open.title}</h2>
              <p className="news-meta"><b>{open.source}</b> · {open.published}</p>
              {open.summary
                ? <p className="news-summary" lang={open.language}>{open.summary}</p>
                : <p className="news-summary">{labels.noSummary}</p>}
              {labels.originalLanguage && <p className="news-meta">{labels.originalLanguage}</p>}
              <div className="actions">
                <a className="btn btn-primary external" href={open.url} target="_blank" rel="noopener noreferrer">{open.readLabel}</a>
                <a className="btn btn-ghost" href={open.shareUrl} target="_blank" rel="noopener noreferrer">{labels.share}</a>
              </div>
              {related.length > 0 && (
                <section className="news-related" aria-label={labels.related}>
                  <h3>{labels.related}</h3>
                  <ul>
                    {related.map((r) => (
                      <li key={r.id}>
                        <button type="button" onClick={() => setOpen(r)}>
                          <Picture src={r.image} category={r.category} />
                          <span><span lang={r.language}>{r.title}</span><small>{r.source}{r.ago && <> · {r.ago}</>}</small></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </article>
        )}
      </dialog>
    </>
  );
}
