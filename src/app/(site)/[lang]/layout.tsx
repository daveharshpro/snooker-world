import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/noto-sans-devanagari/400.css';
import '@fontsource/noto-sans-devanagari/600.css';
import '@fontsource/noto-sans-tamil/400.css';
import '@fontsource/noto-sans-telugu/400.css';
import '@fontsource/noto-sans-bengali/400.css';
import '@fontsource/noto-sans-kannada/400.css';
import '@fontsource/noto-sans-malayalam/400.css';
import '@fontsource/noto-sans-gujarati/400.css';
import '@fontsource/noto-sans-gurmukhi/400.css';
import '../../globals.css';
import { LANGS, LANG_CODES, getT, isLang, type Lang } from '@/lib/i18n';
import { NavTabs, BottomBar, type NavItem } from '@/components/NavTabs';
import { LangSwitcher, ThemeToggle } from '@/components/HeaderControls';
import { InlineScript } from '@/components/InlineScript';
import { FederationFlags } from '@/components/FederationFlags';

export function generateStaticParams() {
  return LANG_CODES.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  themeColor: [{ color: '#07100D' }],
  width: 'device-width', initialScale: 1,
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getT(lang);
  return {
    metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3000'),
    title: { default: `${t('site.name')}: ${t('nav.registration')}`, template: `%s · ${t('site.name')}` },
    description: t('site.tagline'),
    manifest: '/manifest.webmanifest',
  };
}

// Runs before first paint so there's no light/dark flash.
const THEME_SCRIPT = `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}`;

export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const L = (p: string) => `/${lang}${p}`;

  const items: NavItem[] = [
    { key: 'registration', href: L('/registration'), label: t('nav.registration'), primary: true },
    { key: 'home', href: L(''), label: t('nav.home') },
    { key: 'news', href: L('/news'), label: t('nav.news') },
    { key: 'social', href: L('/social'), label: t('nav.social') },
    { key: 'calendar', href: L('/calendar'), label: t('nav.calendar') },
    { key: 'live', href: L('/live'), label: t('nav.live') },
    { key: 'learn', href: L('/learn'), label: t('nav.learn') },
    { key: 'shop', href: L('/shop'), label: t('nav.shop') },
    { key: 'videos', href: L('/videos'), label: t('nav.videos') },
    { key: 'sources', href: L('/sources'), label: t('nav.sources') },
  ];
  const bottom = ['registration', 'home', 'news', 'live'].map((k) => items.find((i) => i.key === k)!);
  const searchIcon = (
    <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.8-3.8" />
    </svg>
  );
  const more = [...items.filter((i) => !bottom.includes(i)),
    { key: 'search', href: L('/search'), label: t('nav.search') },
    { key: 'alerts', href: L('/alerts'), label: t('nav.alerts') }];

  return (
    <html lang={lang} data-theme="dark" suppressHydrationWarning>
      <head>
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body>
        <a className="skip" href="#main">{t('ui.skip')}</a>
        <header className="chrome">
          <div className="wrap">
            <div className="navbar">
              <div className="topbar">
                <Link className="brand" href={L('')}>
                  <span className="logo" aria-hidden="true" />
                  <span>{t('site.name')}</span>
                </Link>
                <FederationFlags lang={lang} label={t('news.chooseOrg')} allLabel={t('reg.all')} />
                <form className="search-form" role="search" action={L('/search')}>
                  <label className="sr-only" htmlFor="q">{t('ui.searchLabel')}</label>
                  <input id="q" name="q" type="search" placeholder={t('ui.searchPlaceholder')} maxLength={80} />
                  <button type="submit" aria-label={t('ui.searchButton')}>{searchIcon}</button>
                </form>
                <Link className="ctrl icon search-link" href={L('/search')} aria-label={t('nav.search')}>{searchIcon}</Link>
                <LangSwitcher langs={LANGS.map((l) => ({ code: l.code, native: l.native }))} current={lang} label={t('ui.language')} />
                <ThemeToggle toLight={t('ui.themeLight')} toDark={t('ui.themeDark')} />
              </div>
              <NavTabs items={items} label={t('nav.main')} />
            </div>
          </div>
        </header>
        <main id="main" className="wrap" tabIndex={-1}>{children}</main>
        <footer className="footer">
          <div className="wrap">
            <div className="footer-inner">
              <p>{t('footer.note')}</p>
              <div className="links">
                <Link href={L('/sources')}>{t('nav.sources')}</Link>
                <Link href={L('/alerts')}>{t('nav.alerts')}</Link>
                {process.env.CONTACT_EMAIL
                  ? <a href={`mailto:${process.env.CONTACT_EMAIL}`}>{t('footer.corrections')}</a>
                  : <Link href={L('/sources#corrections')}>{t('footer.corrections')}</Link>}
              </div>
            </div>
          </div>
        </footer>
        <BottomBar items={bottom} label={t('nav.main')} moreLabel={t('nav.more')} moreItems={more} />
      </body>
    </html>
  );
}
