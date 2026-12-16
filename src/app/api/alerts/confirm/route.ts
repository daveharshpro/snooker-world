import { db } from '@/lib/db';
import { DEFAULT_LANG, isLang } from '@/lib/i18n';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const token = u.searchParams.get('token') ?? '';
  const lang = isLang(u.searchParams.get('lang')) ? u.searchParams.get('lang')! : DEFAULT_LANG;
  const site = process.env.SITE_URL ?? u.origin;
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return Response.redirect(`${site}/${lang}/alerts?error=1`, 303);
  const rows = await db()`
    UPDATE alert_subscriptions SET confirmed_at = COALESCE(confirmed_at, now()), unsubscribed_at = NULL
     WHERE confirm_token = ${token} RETURNING id`;
  return Response.redirect(`${site}/${lang}/alerts?${rows.length ? 'confirmed=1' : 'error=1'}`, 303);
}
