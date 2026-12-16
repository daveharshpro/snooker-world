/**
 * Deadline reminders. Runs hourly. For each confirmed subscription and each
 * live entry it covers, sends one reminder per threshold (default 3 days and
 * 1 day before closing). alert_deliveries' unique key stops duplicates.
 */
import { db } from '../src/lib/db';
import { DEFAULT_LANG, getT, isLang, type Lang } from '../src/lib/i18n';
import { fmtDateTime } from '../src/lib/format';
import { channelEnabled, sendEmail, sendPush, sendWhatsAppTemplate } from '../src/lib/alerts';

export async function remindersOnce() {
  const sql = db();
  const site = process.env.SITE_URL ?? 'http://localhost:3000';
  const due = await sql<{
    sub_id: string; channel: 'email' | 'whatsapp' | 'web_push'; address: string; locale: string; push_keys: { p256dh: string; auth: string } | null;
    confirm_token: string; window_id: string; name: string; slug: string; closes_at: Date; kind: string; register_url: string | null;
  }[]>`
    SELECT s.id AS sub_id, s.channel, s.address, s.locale::text AS locale, s.push_keys, s.confirm_token,
           r.id AS window_id, r.tournament_name AS name, r.tournament_slug AS slug, r.closes_at, r.official_register_url AS register_url,
           'closing_' || extract(day FROM th.before)::int || 'd' AS kind
      FROM alert_subscriptions s
      CROSS JOIN LATERAL unnest(s.remind_before) AS th(before)
      JOIN public_registration r ON r.status IN ('open','closing_soon') AND r.closes_at IS NOT NULL
       AND r.closes_at - now() <= th.before AND r.closes_at > now()
     WHERE s.confirmed_at IS NOT NULL AND s.unsubscribed_at IS NULL
       AND (cardinality(s.tournament_ids) = 0 OR r.tournament_id = ANY(s.tournament_ids))
       AND (s.filters->>'region' IS NULL OR r.region::text = s.filters->>'region')
       AND NOT EXISTS (SELECT 1 FROM alert_deliveries d WHERE d.subscription_id = s.id AND d.window_id = r.id
                       AND d.kind = 'closing_' || extract(day FROM th.before)::int || 'd')`;
  let sent = 0, failed = 0;
  for (const d of due) {
    if (!channelEnabled(d.channel)) continue;
    const lang: Lang = isLang(d.locale) ? d.locale : DEFAULT_LANG;
    const t = getT(lang);
    const url = `${site}/${lang}/tournaments/${d.slug}`;
    const deadline = fmtDateTime(d.closes_at, lang)!;
    const unsub = `${site}/api/alerts/unsubscribe?token=${d.confirm_token}&lang=${lang}`;
    let msgId: string | null = null;
    try {
      if (d.channel === 'email') {
        await sendEmail(d.address, `${t('home.closingSoon')}: ${d.name}`,
          `${t('reg.shareText', { name: d.name, deadline, url })}\n\n${d.register_url ? `${t('reg.register')}: ${d.register_url}\n\n` : ''}${unsub}\n`);
      } else if (d.channel === 'web_push' && d.push_keys) {
        await sendPush(d.address, d.push_keys, { title: t('home.closingSoon'), body: `${d.name}: ${deadline}`, url });
      } else if (d.channel === 'whatsapp') {
        msgId = await sendWhatsAppTemplate(d.address, process.env.WHATSAPP_TEMPLATE_NAME!, lang, [d.name, deadline, url]);
      }
      await sql`INSERT INTO alert_deliveries (subscription_id, window_id, kind, provider_msg_id, status)
                VALUES (${d.sub_id}, ${d.window_id}, ${d.kind}, ${msgId}, 'sent') ON CONFLICT DO NOTHING`;
      sent++;
    } catch (e) {
      failed++;
      const gone = /410|404/.test(String((e as Error).message ?? e)) && d.channel === 'web_push';
      if (gone) await sql`UPDATE alert_subscriptions SET unsubscribed_at = now() WHERE id = ${d.sub_id}`; // expired push endpoint
      console.error('reminder failed', d.channel, (e as Error).message);
    }
  }
  return { due: due.length, sent, failed };
}
