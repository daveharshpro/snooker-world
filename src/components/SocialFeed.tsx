'use client';

import { useEffect, useRef, useState } from 'react';
import { VideoPlayer, VideoThumb, type VideoTile } from './VideoGrid';

export interface SocialCard {
  id: string;
  kind: 'post' | 'embed' | 'clip';
  platform: string;
  platformLabel: string;
  url: string;
  ago: string | null;
  published: string;
  language: string;
  groupLabel: string;
  /** kind "post": a Bluesky post shown natively */
  author?: { name: string; handle: string; avatar: string | null };
  text?: string;
  images?: { thumb: string; full: string; alt: string }[];
  link?: { url: string; title: string; description: string; thumb: string | null } | null;
  videoThumb?: string | null;
  counts?: { likes: number; reposts: number; replies: number };
  /** kind "embed": a post added by staff, shown with the platform's own embed */
  caption?: string;
  /** kind "clip": a YouTube Short */
  video?: VideoTile;
}

interface Labels { viewOn: string; close: string; liveNow: string; upcoming: string; upNext: string; watchOn: string; share: string; play: string }

const SCRIPTS: Record<string, string> = {
  x: 'https://platform.twitter.com/widgets.js',
  instagram: 'https://www.instagram.com/embed.js',
  tiktok: 'https://www.tiktok.com/embed.js',
};

/** Loads a platform's embed script once, then asks it to draw any new embeds. */
function useEmbedScript(platform: string, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const src = SCRIPTS[platform];
    if (!src || !ref.current) return;
    const w = window as unknown as { twttr?: { widgets?: { load: (el?: HTMLElement) => void } }; instgrm?: { Embeds: { process: () => void } } };
    const draw = () => {
      if (platform === 'x') w.twttr?.widgets?.load(ref.current ?? undefined);
      if (platform === 'instagram') w.instgrm?.Embeds.process();
    };
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing) { draw(); if (platform === 'tiktok') { existing.remove(); } else return; }
    const s = document.createElement('script');
    s.src = src; s.async = true; s.onload = draw;
    document.body.appendChild(s);
  }, [platform, ref]);
}

function Embed({ card }: { card: SocialCard }) {
  const ref = useRef<HTMLDivElement>(null);
  useEmbedScript(card.platform, ref);
  const { platform, url } = card;
  let body: React.ReactNode;
  if (platform === 'x') {
    body = <blockquote className="twitter-tweet" data-theme="dark" data-dnt="true"><a href={url.replace('://x.com/', '://twitter.com/')}>{card.caption}</a></blockquote>;
  } else if (platform === 'instagram') {
    body = <blockquote className="instagram-media" data-instgrm-permalink={url} data-instgrm-version="14"><a href={url}>{card.caption}</a></blockquote>;
  } else if (platform === 'tiktok') {
    const id = /\/video\/(\d+)/.exec(url)?.[1];
    body = <blockquote className="tiktok-embed" cite={url} data-video-id={id}><a href={url}>{card.caption}</a></blockquote>;
  } else if (platform === 'facebook') {
    body = <iframe className="fb-embed" src={`https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(url)}&show_text=true&width=500`}
                   title={card.caption} loading="lazy" allow="encrypted-media; picture-in-picture" />;
  } else if (platform === 'youtube') {
    const id = /(?:shorts\/|v=|youtu\.be\/)([\w-]{11})/.exec(url)?.[1];
    body = id && <div className="video-frame"><iframe src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`} title={card.caption} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen /></div>;
  }
  return <div className="social-embed" ref={ref}>{body}</div>;
}

/** Plain text with web addresses made clickable. */
function Linked({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+|www\.[^\s]+)/g);
  return <>{parts.map((p, i) => (i % 2
    ? <a key={i} href={p.startsWith('http') ? p : `https://${p}`} target="_blank" rel="noopener noreferrer nofollow">{p.replace(/^https?:\/\//, '')}</a>
    : p))}</>;
}

const Platform = ({ id, label }: { id: string; label: string }) => <span className={`platform-badge p-${id}`}>{label}</span>;

export function SocialFeed({ cards, labels }: { cards: SocialCard[]; labels: Labels }) {
  const [video, setVideo] = useState<VideoTile | null>(null);
  const clips = cards.flatMap((c) => (c.video ? [c.video] : []));
  return (
    <>
      <ul className="social-feed">
        {cards.map((c) => (
          <li key={c.id} className="social-card">
            <header>
              {c.author?.avatar ? <img className="avatar" src={c.author.avatar} alt="" loading="lazy" referrerPolicy="no-referrer" />
                : <span className={`avatar p-${c.platform}`} aria-hidden="true">{(c.author?.name ?? c.video?.channel ?? c.platformLabel)[0]}</span>}
              <span className="who">
                <b>{c.author?.name ?? c.video?.channel ?? c.caption ?? c.platformLabel}</b>
                <small>{c.author ? `@${c.author.handle}` : c.groupLabel}{c.ago && <> · {c.ago}</>}</small>
              </span>
              <Platform id={c.platform} label={c.platformLabel} />
            </header>

            {c.kind === 'post' && (
              <>
                {c.text && <p className="social-text" lang={c.language}><Linked text={c.text} /></p>}
                {c.images && c.images.length > 0 && (
                  <div className={`social-images n${Math.min(c.images.length, 4)}`}>
                    {c.images.map((im) => (
                      <a key={im.full} href={im.full} target="_blank" rel="noopener noreferrer">
                        <img src={im.thumb} alt={im.alt} loading="lazy" referrerPolicy="no-referrer" />
                      </a>
                    ))}
                  </div>
                )}
                {c.videoThumb && (
                  <a className="social-video" href={c.url} target="_blank" rel="noopener noreferrer" aria-label={labels.viewOn}>
                    <img src={c.videoThumb} alt="" loading="lazy" referrerPolicy="no-referrer" /><span className="video-play" aria-hidden="true">▶</span>
                  </a>
                )}
                {c.link && (
                  <a className="social-link" href={c.link.url} target="_blank" rel="noopener noreferrer nofollow">
                    {c.link.thumb && <img src={c.link.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" />}
                    <span><b>{c.link.title || c.link.url}</b><small>{new URL(c.link.url).hostname.replace(/^www\./, '')}</small></span>
                  </a>
                )}
              </>
            )}

            {c.kind === 'embed' && <Embed card={c} />}

            {c.kind === 'clip' && c.video && (
              <button type="button" className="social-clip" onClick={() => setVideo(c.video!)} aria-label={`${labels.play}: ${c.video.title}`}>
                <VideoThumb v={c.video} labels={labels} />
                <span className="social-text" lang={c.language}>{c.video.title}</span>
              </button>
            )}

            <footer>
              {c.counts && (
                <span className="social-counts" aria-hidden="true">
                  <span>💬 {c.counts.replies}</span><span>🔁 {c.counts.reposts}</span><span>♥ {c.counts.likes}</span>
                </span>
              )}
              <a className="external" href={c.url} target="_blank" rel="noopener noreferrer">{labels.viewOn.replace('{platform}', c.platformLabel)}</a>
            </footer>
          </li>
        ))}
      </ul>
      <VideoPlayer open={video} items={clips} labels={labels} onPick={setVideo} onClose={() => setVideo(null)} />
    </>
  );
}
