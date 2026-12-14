'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { isOrg, ORGS, type Org } from '@/lib/news/orgs';

/**
 * Flags in the header of every page. The choice applies to the whole site (news, videos,
 * social, registration, search) and is remembered in a cookie set in proxy.ts until "All"
 * is chosen. Choosing one reloads the page you are on; it never sends you elsewhere.
 */
export function FederationFlags({ lang, label, allLabel }: { lang: string; label: string; allLabel: string }) {
  const pathname = usePathname();
  const [selected, setSelected] = useState<Org | null>(null);
  const [query, setQuery] = useState('');
  useEffect(() => {
    const saved = /(?:^|; )org=([^;]*)/.exec(document.cookie)?.[1];
    setSelected(isOrg(saved) ? saved : null);
    // Keep the page's own filters (tab, category…), but start again from page 1.
    const p = new URLSearchParams(location.search);
    p.delete('org'); p.delete('page');
    setQuery(p.toString());
  }, [pathname]);

  const base = pathname?.startsWith(`/${lang}`) ? pathname : `/${lang}`;
  const href = (org: string) => `${base}?${query ? `${query}&` : ''}org=${org}`;

  // Plain <a>, not <Link>: prefetching these addresses would change the saved choice.
  return (
    <nav className="fed-bar" aria-label={label}>
      <ul>
        <li>
          <a className="fed-flag" href={href('all')} aria-current={selected ? undefined : 'true'}>
            <b>{allLabel}</b>
          </a>
        </li>
        {(Object.keys(ORGS) as Org[]).map((key) => {
          const o = ORGS[key];
          return (
            <li key={key}>
              <a className="fed-flag" href={href(key)} title={o.name} aria-current={selected === key ? 'true' : undefined}>
                <img src={o.logo} alt="" width={o.width} height={o.height} />
                <b lang="en">{o.code}</b>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
