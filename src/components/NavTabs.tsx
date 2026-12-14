'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface NavItem { key: string; href: string; label: string; primary?: boolean }

function activeKey(pathname: string, items: NavItem[]) {
  // "/hi" → home, "/hi/registration/..." → registration, tournaments count as registration
  const seg = pathname.split('/')[2] ?? '';
  if (seg === '' ) return 'home';
  if (seg === 'tournaments') return 'registration';
  return items.find((i) => i.key === seg)?.key ?? '';
}

/** Desktop navigation row. */
export function NavTabs({ items, label }: { items: NavItem[]; label: string }) {
  const active = activeKey(usePathname(), items);
  return (
    <nav className="tabs" aria-label={label}>
      <ul>
        {items.map((i) => (
          <li key={i.key}>
            <Link href={i.href} className={i.primary ? 'primary' : undefined} aria-current={active === i.key ? 'page' : undefined}>
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Mobile bottom bar: Registration · Home · News · Live · More. */
export function BottomBar({ items, label, moreLabel, moreItems }: { items: NavItem[]; label: string; moreLabel: string; moreItems: NavItem[] }) {
  const pathname = usePathname();
  const active = activeKey(pathname, [...items, ...moreItems]);
  return (
    <nav className="bottombar" aria-label={label}>
      {items.map((i) => (
        <Link key={i.key} href={i.href} className={i.primary ? 'primary' : undefined} aria-current={active === i.key ? 'page' : undefined}>
          <Icon name={i.key} />
          <span>{i.label}</span>
        </Link>
      ))}
      <details key={pathname}>
        <summary><Icon name="more" /><span>{moreLabel}</span></summary>
        <div className="more-menu">
          {moreItems.map((i) => (
            <Link key={i.key} href={i.href} aria-current={active === i.key ? 'page' : undefined}>{i.label}</Link>
          ))}
        </div>
      </details>
    </nav>
  );
}

function Icon({ name }: { name: string }) {
  const p: Record<string, string> = {
    registration: 'M5 4h14v16H5zM9 8h6M9 12h6M9 16h3',
    home: 'M3 11l9-7 9 7v9h-6v-6H9v6H3z',
    news: 'M4 5h13v14H4zM17 8h3v9a2 2 0 0 1-2 2M7 9h7M7 13h7',
    live: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
  };
  return (
    <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'more' ? 3.5 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={p[name] ?? p.more} />
    </svg>
  );
}
