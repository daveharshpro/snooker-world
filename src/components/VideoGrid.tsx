'use client';

import { useEffect, useRef, useState } from 'react';

/** Everything is formatted on the server, so server and browser render the same text. */
export interface VideoTile {
  id: string;
  videoId: string;
  title: string;
  summary: string | null;
  image: string | null;
  url: string;
  channel: string;
  category: string;
  categoryLabel: string;
  duration: string | null;
  live: 'live' | 'upcoming' | 'none';
  /** "1.2K views", "3,400 watching", "Starts 5 Jan, 7:00 pm" */
  stat: string | null;
  ago: string | null;
  published: string;
  language: string;
  vertical: boolean;
  shareUrl: string;
}

interface Labels { close: string; liveNow: string; upcoming: string; upNext: string; watchOn: string; share: string; play: string }

export function VideoThumb({ v, labels, eager }: { v: VideoTile; labels: Pick<Labels, 'liveNow' | 'upcoming'>; eager?: boolean }) {
  return (
    <span className={`video-thumb${v.vertical ? ' vertical' : ''}`}>
      {v.image && <img src={v.image} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" />}
      <span className="video-play" aria-hidden="true">▶</span>
      {v.live === 'live' ? <span className="video-badge live">● {labels.liveNow}</span>
        : v.live === 'upcoming' ? <span className="video-badge soon">{labels.upcoming}</span>
        : v.duration && <span className="video-badge">{v.duration}</span>}
    </span>
  );
}

/** The player popup: an official YouTube embed (privacy-enhanced, captions on). */
export function VideoPlayer({ open, items, labels, onPick, onClose }: {
  open: VideoTile | null; items: VideoTile[]; labels: Labels; onPick: (v: VideoTile) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d || !open) return;
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }, [open]);
  const close = () => dialog.current?.close();
  const next = open ? items.filter((i) => i.id !== open.id && i.category === open.category).slice(0, 4) : [];

  return (
    <dialog ref={dialog} className={`news-modal video-modal${open?.vertical ? ' vertical' : ''}`} aria-labelledby="video-modal-title"
            onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      {open && (
        <article key={open.id}>
          <button type="button" className="news-close" onClick={close} aria-label={labels.close}>✕</button>
          <div className="video-frame">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(open.videoId)}?autoplay=1&rel=0&cc_load_policy=1&playsinline=1`}
              title={open.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin" />
          </div>
          <div className="news-modal-body">
            <p className="news-chips">
              {open.live === 'live' && <span className="chip closing_soon">● {labels.liveNow}</span>}
              <span className={`chip vcat-${open.category}`}>{open.categoryLabel}</span>
            </p>
            <h2 id="video-modal-title" lang={open.language}>{open.title}</h2>
            <p className="news-meta"><b>{open.channel}</b> · {open.published}{open.stat && <> · {open.stat}</>}</p>
            {open.summary && <p className="video-desc" lang={open.language}>{open.summary}</p>}
            <div className="actions">
              <a className="btn btn-primary external" href={open.url} target="_blank" rel="noopener noreferrer">{labels.watchOn}</a>
              <a className="btn btn-ghost" href={open.shareUrl} target="_blank" rel="noopener noreferrer">{labels.share}</a>
            </div>
            {next.length > 0 && (
              <section className="news-related" aria-label={labels.upNext}>
                <h3>{labels.upNext}</h3>
                <ul>
                  {next.map((r) => (
                    <li key={r.id}>
                      <button type="button" onClick={() => onPick(r)}>
                        <VideoThumb v={r} labels={labels} />
                        <span><span lang={r.language}>{r.title}</span><small>{r.channel}{r.ago && <> · {r.ago}</>}</small></span>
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
  );
}

/** Video tiles; choosing one plays it in a popup. */
export function VideoGrid({ items, labels, variant = 'grid' }: { items: VideoTile[]; labels: Labels; variant?: 'grid' | 'shorts' }) {
  const [open, setOpen] = useState<VideoTile | null>(null);
  return (
    <>
      <ul className={variant === 'shorts' ? 'video-grid shorts' : 'video-grid'}>
        {items.map((v, i) => (
          <li key={v.id} className="video-tile">
            {/* A real link, so it still works without JavaScript or with "open in new tab". */}
            <a href={v.url} target="_blank" rel="noopener noreferrer" aria-haspopup="dialog" aria-label={`${labels.play}: ${v.title}`}
               onClick={(e) => {
                 if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                 e.preventDefault();
                 setOpen(v);
               }}>
              <VideoThumb v={v} labels={labels} eager={i < 4} />
              <span className="video-body">
                <span className="video-title" lang={v.language}>{v.title}</span>
                <span className="news-meta"><b>{v.channel}</b>{v.stat && <> · {v.stat}</>}{v.ago && <> · {v.ago}</>}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <VideoPlayer open={open} items={items} labels={labels} onPick={setOpen} onClose={() => setOpen(null)} />
    </>
  );
}
