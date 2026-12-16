import { db } from '@/lib/db';
import { DEFAULT_LANG, isLang } from '@/lib/i18n';

/** One-click unsubscribe link included in every reminder. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const token = u.searchParams.get('token') ?? '';
  const lang = isLang(u.searchParams.get('lang')) ? u.searchParams.get('lang')! : DEFAULT_LANG;
  const site = process.env.SITE_URL ?? u.origin;
  if (/^[A-Za-z0-9_-]{20,64}$/.test(token)) {
    await db()`UPDATE alert_subscriptions SET unsubscribed_at = now() WHERE confirm_token = ${token}`;
  }
  return Response.redirect(`${site}/${lang}/alerts?unsubscribed=1`, 303);
}
export const POST = GET; // RFC 8058 one-click
