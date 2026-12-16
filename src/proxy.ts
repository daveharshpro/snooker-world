import { NextResponse, type NextRequest } from 'next/server';
import { DEFAULT_LANG, isLang } from '@/lib/i18n';
import { isOrg } from '@/lib/news/orgs';

/**
 * - "/" and un-prefixed public paths go to the visitor's saved language, else English.
 * - Remembers the language the visitor is browsing in.
 * - Remembers the flag (WPBSA / IBSF / all) the visitor chose.
 * Admin auth is checked in the admin pages and actions themselves (server-side).
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const first = pathname.split('/')[1];

  if (isLang(first)) {
    const res = NextResponse.next();
    if (req.cookies.get('lang')?.value !== first) {
      res.cookies.set('lang', first, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
    }
    const org = req.nextUrl.searchParams.get('org');
    if (isOrg(org)) res.cookies.set('org', org, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
    else if (org === 'all') res.cookies.delete('org');
    return res;
  }

  const saved = req.cookies.get('lang')?.value;
  const lang = isLang(saved) ? saved : DEFAULT_LANG;
  const url = req.nextUrl.clone();
  url.pathname = `/${lang}${pathname === '/' ? '' : pathname}`;
  url.search = search;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals, API routes, admin, and files with an extension.
  matcher: ['/((?!_next|api|admin|favicon|sw\\.js|manifest|robots|sitemap|.*\\..*).*)'],
};
