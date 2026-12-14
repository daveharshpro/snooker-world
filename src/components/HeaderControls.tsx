'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

interface LangOpt { code: string; native: string }

/** Language menu: plain links (works without JavaScript), keeps the current page. */
export function LangSwitcher({ langs, current, label }: { langs: LangOpt[]; current: string; label: string }) {
  const pathname = usePathname();
  const rest = pathname.split('/').slice(2).join('/');
  const cur = langs.find((l) => l.code === current);
  const menu = useRef<HTMLDetailsElement>(null);
  // Close on a click elsewhere or on Escape, like any other menu.
  useEffect(() => {
    const close = (e: Event) => {
      const d = menu.current;
      if (!d?.open) return;
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !d.contains(e.target as Node)) d.open = false;
    };
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', close); };
  }, []);
  return (
    <details className="cal lang" ref={menu}>
      <summary className="ctrl" aria-label={`${label}: ${cur?.native}`}>
        <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
        </svg>
        <span>{cur?.native}</span>
      </summary>
      <div className="menu" role="list" style={{ right: 0, left: 'auto' }}>
        {langs.map((l) => (
          <a key={l.code} role="listitem" href={`/${l.code}${rest ? '/' + rest : ''}`} lang={l.code} hrefLang={l.code}
             aria-current={l.code === current ? 'true' : undefined} style={l.code === current ? { fontWeight: 700 } : undefined}>
            {l.native}
          </a>
        ))}
      </div>
    </details>
  );
}

/** Dark/light toggle, remembered per browser. */
export function ThemeToggle({ toLight, toDark }: { toLight: string; toDark: string }) {
  // The inline script in the layout sets data-theme before first paint; read it here.
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  useEffect(() => { setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'); }, []);
  const flip = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch { /* storage may be blocked */ }
    setTheme(next);
  };
  return (
    <button type="button" className="ctrl icon" onClick={flip} aria-label={theme === 'dark' ? toLight : toDark} title={theme === 'dark' ? toLight : toDark}>
      <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        {theme === 'dark'
          ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
          : <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />}
      </svg>
    </button>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return <Link href={href} className="linkbtn">← {label}</Link>;
}
