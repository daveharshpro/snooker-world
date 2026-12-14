'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const CHECK_EVERY = 20_000;

/**
 * Keeps live scores current: asks /api/live for a fingerprint every 20 seconds (which also
 * starts a fresh read from the scoring services when due) and redraws when anything changed.
 */
export function LiveScoresRefresh({ version, label }: { version: string; label: string }) {
  const router = useRouter();
  useEffect(() => {
    const check = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch('/api/live?version=1', { cache: 'no-store' });
        if (res.ok && (await res.json()).version !== version) router.refresh();
      } catch { /* offline: try again next time */ }
    };
    const timer = setInterval(check, CHECK_EVERY);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, [version, router]);
  return <p className="news-live"><span aria-hidden="true" />{label}</p>;
}
