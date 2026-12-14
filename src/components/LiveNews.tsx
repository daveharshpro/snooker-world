'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const CHECK_EVERY = 60_000;

/**
 * Keeps the page current without reloading it: asks the API every minute (which
 * also starts a fresh import when one is due) and redraws when stories arrive.
 */
export function LiveNews({ org, version, label, endpoint = '/api/news' }: { org?: string; version: string; label: string; endpoint?: string }) {
  const router = useRouter();

  useEffect(() => {
    const check = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`${endpoint}?limit=1${org ? `&org=${org}` : ''}`, { cache: 'no-store' });
        if (!res.ok) return;
        const { total, items } = await res.json();
        // Videos add the number of live streams, so a stream starting or ending redraws too.
        const live = endpoint === '/api/videos' ? `:${(await (await fetch(`${endpoint}?live=1&limit=1${org ? `&org=${org}` : ''}`, { cache: 'no-store' })).json()).total}` : '';
        if (`${total}:${items[0]?.id ?? ''}${live}` !== version) router.refresh();
      } catch { /* offline: try again next time */ }
    };
    const timer = setInterval(check, CHECK_EVERY);
    document.addEventListener('visibilitychange', check); // catch up when the tab is reopened
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [org, version, router, endpoint]);

  return <p className="news-live"><span aria-hidden="true" />{label}</p>;
}
