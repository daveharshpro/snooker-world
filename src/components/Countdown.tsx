'use client';

import { useEffect, useState } from 'react';

/**
 * Scoreboard countdown to a deadline. Updates every 30 s. Screen readers get the
 * static deadline (in the card) rather than a ticking announcement.
 */
export function Countdown({ to, units, closedLabel }: { to: string; units: { d: string; h: string; m: string }; closedLabel: string }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  // Server render uses the build/request time; the client corrects it on mount.
  const s = Math.max(0, ((target - (now ?? Date.now())) / 1000) | 0);
  if (s === 0) return <span>{closedLabel}</span>;
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    <span aria-hidden="true" suppressHydrationWarning className="cd">
      <span>{p(d)}{units.d}</span> <span>{p(h)}{units.h}</span> <span>{p(m)}{units.m}</span>
    </span>
  );
}

/** "View original" toggle for translated text. */
export function ViewOriginal({ label, text, lang }: { label: string; text: string; lang: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" className="linkbtn" aria-expanded={open} onClick={() => setOpen(!open)}>{label}</button>
      {open && <p className="orig" lang={lang}>{text}</p>}
    </div>
  );
}
