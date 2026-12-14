/**
 * Alert channels. Each one is off until its environment variables are set,
 * and the UI says so rather than silently dropping sign-ups.
 */
import * as nodemailerNs from 'nodemailer';
import type { Transporter } from 'nodemailer';
import * as webpushNs from 'web-push';

// web-push is CommonJS; this works under both Next's bundler and plain Node ESM (the workers).
const webpush = ((webpushNs as unknown as { default?: typeof webpushNs }).default ?? webpushNs);

export type Channel = 'email' | 'whatsapp' | 'web_push';

export function channelEnabled(c: Channel): boolean {
  if (c === 'email') return !!(process.env.SMTP_URL && process.env.ALERT_FROM_EMAIL);
  if (c === 'web_push') return !!(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);
  if (c === 'whatsapp') return !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_TEMPLATE_NAME && process.env.WHATSAPP_CONFIRM_TEMPLATE);
  return false;
}

let mailer: Transporter | null = null;
export async function sendEmail(to: string, subject: string, text: string) {
  if (!channelEnabled('email')) throw new Error('email channel not configured');
  const nodemailer = (nodemailerNs as unknown as { default?: typeof nodemailerNs }).default ?? nodemailerNs;
  mailer ??= nodemailer.createTransport(process.env.SMTP_URL!);
  return mailer.sendMail({ from: process.env.ALERT_FROM_EMAIL, to, subject, text });
}

export async function sendPush(endpoint: string, keys: { p256dh: string; auth: string }, payload: { title: string; body: string; url: string }) {
  if (!channelEnabled('web_push')) throw new Error('web push not configured');
  webpush.setVapidDetails(process.env.VAPID_SUBJECT!, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  return webpush.sendNotification({ endpoint, keys }, JSON.stringify(payload), { TTL: 60 * 60 * 24 });
}

/**
 * WhatsApp Cloud API template message. Templates must be approved by Meta first.
 * `bodyParams` fill {{1}}, {{2}}...; `buttonParam` fills a URL button's dynamic suffix.
 */
export async function sendWhatsAppTemplate(toE164: string, template: string, langCode: string, bodyParams: string[], buttonParam?: string) {
  if (!channelEnabled('whatsapp')) throw new Error('whatsapp not configured');
  const components: unknown[] = [{ type: 'body', parameters: bodyParams.map((text) => ({ type: 'text', text })) }];
  if (buttonParam) components.push({ type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: buttonParam }] });
  const res = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v21.0"}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to: toE164.replace(/^\+/, ''), type: 'template',
      template: { name: template, language: { code: langCode }, components },
    }),
  });
  if (!res.ok) throw new Error(`WhatsApp API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const j = (await res.json()) as { messages?: { id: string }[] };
  return j.messages?.[0]?.id ?? null;
}

export function normaliseE164(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, '');
  const s = digits.startsWith('+') ? digits : digits.length === 10 ? `+91${digits}` : `+${digits}`;
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}
