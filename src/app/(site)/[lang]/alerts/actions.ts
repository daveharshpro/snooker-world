'use server';

import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/lib/db';
import { DEFAULT_LANG, isLang, getT } from '@/lib/i18n';
import { rateLimit } from '@/lib/ratelimit';
import { channelEnabled, normaliseE164, sendEmail, sendWhatsAppTemplate } from '@/lib/alerts';

const Form = z.object({
  lang: z.string().refine(isLang),
  channel: z.enum(['email', 'whatsapp']),
  address: z.string().trim().min(3).max(200),
  scope: z.enum(['india', 'all', 'one']),
  tournament: z.string().uuid().optional().or(z.literal('')),
  consent: z.literal('on'),
});

export async function subscribe(formData: FormData) {
  const parsed = Form.safeParse(Object.fromEntries(formData));
  const lang = isLang(String(formData.get('lang'))) ? String(formData.get('lang')) : DEFAULT_LANG;
  const back = (q: string) => redirect(`/${lang}/alerts?${q}`);
  if (!parsed.success) back('error=1');
  const f = parsed.data!;
  if (!(await rateLimit('subscribe', 5, 3600))) back('error=rate');
  if (!channelEnabled(f.channel)) back(`error=unavailable&c=${f.channel}`);

  let address = f.address;
  if (f.channel === 'email') {
    if (!z.string().email().safeParse(address).success) back('error=1');
    address = address.toLowerCase();
  } else {
    const e164 = normaliseE164(address);
    if (!e164) back('error=1');
    address = e164!;
  }

  const token = randomBytes(24).toString('base64url');
  const filters = f.scope === 'india' ? { region: 'india' } : {};
  const tournamentIds = f.scope === 'one' && f.tournament ? [f.tournament] : [];
  const sql = db();
  await sql`
    INSERT INTO alert_subscriptions (channel, address, locale, filters, tournament_ids, consent_at, confirm_token)
    VALUES (${f.channel}::channel_t, ${address}, ${f.lang}::lang_t, ${sql.json(filters)}, ${tournamentIds}::uuid[], now(), ${token})
    ON CONFLICT (channel, address) DO UPDATE
      SET locale = EXCLUDED.locale, filters = EXCLUDED.filters, tournament_ids = EXCLUDED.tournament_ids,
          consent_at = now(), confirm_token = EXCLUDED.confirm_token, unsubscribed_at = NULL`;

  const site = process.env.SITE_URL ?? 'http://localhost:3000';
  const t = getT(f.lang as Parameters<typeof getT>[0]);
  const confirmUrl = `${site}/api/alerts/confirm?token=${token}&lang=${f.lang}`;
  try {
    if (f.channel === 'email') {
      await sendEmail(address, `${t('site.name')}: ${t('alerts.title')}`, `${t('alerts.consent')}\n\n${confirmUrl}\n`);
    } else {
      // Approved template with a URL button whose dynamic suffix is the token.
      await sendWhatsAppTemplate(address, process.env.WHATSAPP_CONFIRM_TEMPLATE!, f.lang === 'en' ? 'en' : f.lang, [t('site.name')], `${token}&lang=${f.lang}`);
    }
  } catch (err) {
    console.error('confirmation send failed', err);
    back('error=1');
  }
  back('ok=1');
}
