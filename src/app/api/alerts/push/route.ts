import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { db } from '@/lib/db';
import { isLang } from '@/lib/i18n';
import { channelEnabled } from '@/lib/alerts';
import { rateLimit } from '@/lib/ratelimit';

const Body = z.object({
  subscription: z.object({
    endpoint: z.string().url().max(1000).refine((u) => u.startsWith('https://')),
    keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }),
  }),
  lang: z.string().refine(isLang),
  tournamentId: z.string().uuid().nullable(),
});

export async function POST(req: Request) {
  if (!channelEnabled('web_push')) return new Response('Not enabled', { status: 503 });
  if (!(await rateLimit('push', 10, 3600))) return new Response('Too many requests', { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response('Bad request', { status: 400 });
  const { subscription, lang, tournamentId } = parsed.data;
  const sql = db();
  // The browser's permission prompt is the explicit opt-in, so it's confirmed at once.
  await sql`
    INSERT INTO alert_subscriptions (channel, address, locale, filters, tournament_ids, consent_at, confirmed_at, confirm_token, push_keys)
    VALUES ('web_push', ${subscription.endpoint}, ${lang}::lang_t, ${sql.json(tournamentId ? {} : { region: 'india' })},
            ${tournamentId ? [tournamentId] : []}::uuid[], now(), now(), ${randomBytes(24).toString('base64url')}, ${sql.json(subscription.keys)})
    ON CONFLICT (channel, address) DO UPDATE SET push_keys = EXCLUDED.push_keys, unsubscribed_at = NULL,
      tournament_ids = (SELECT ARRAY(SELECT DISTINCT unnest(alert_subscriptions.tournament_ids || EXCLUDED.tournament_ids)))`;
  return Response.json({ ok: true });
}
