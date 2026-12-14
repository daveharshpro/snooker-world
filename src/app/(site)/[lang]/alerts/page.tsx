import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getT, isLang, type Lang } from '@/lib/i18n';
import { channelEnabled } from '@/lib/alerts';
import { subscribe } from './actions';
import { PushSubscribe } from './PushSubscribe';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? { title: getT(lang)('alerts.title'), robots: { index: false } } : {};
}

export default async function AlertsPage({ params, searchParams }: {
  params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const sp = await searchParams;
  const tid = sp.t && /^[0-9a-f-]{36}$/i.test(sp.t) ? sp.t : null;
  const tour = tid ? (await db()<{ id: string; name_original: string }[]>`
      SELECT id, name_original FROM tournaments WHERE id = ${tid} AND verify_status IN ('verified','changed_needs_review')`)[0] : null;
  const email = channelEnabled('email'), wa = channelEnabled('whatsapp'), push = channelEnabled('web_push');
  const flash = sp.ok ? t('alerts.ok') : sp.confirmed ? t('alerts.confirmed') : sp.unsubscribed ? t('alerts.unsubscribed')
    : sp.error === 'unavailable' ? t('alerts.unavailable', { channel: t(`alerts.${sp.c === 'whatsapp' ? 'whatsapp' : 'email'}`) })
    : sp.error ? t('alerts.error') : null;

  return (
    <>
      <h1 className="page-title">{t('alerts.title')}</h1>
      <p className="lede">{t('alerts.intro')}</p>
      {flash && <p className={`flash ${sp.error ? 'err' : 'ok'}`} role="status">{flash}</p>}

      <div className="grid2">
        <form action={subscribe} className="panel" style={{ display: 'grid', gap: 'var(--space-4)' }}>
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="tournament" value={tour?.id ?? ''} />
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 6 }}>
            <legend style={{ fontWeight: 600, marginBottom: 6 }}>{t('alerts.channel')}</legend>
            <label className="choice">
              <input type="radio" name="channel" value="email" defaultChecked disabled={!email} /> {t('alerts.email')}
              {!email && <small>({t('alerts.unavailable', { channel: t('alerts.email') })})</small>}
            </label>
            <label className="choice">
              <input type="radio" name="channel" value="whatsapp" disabled={!wa} /> {t('alerts.whatsapp')}
              {!wa && <small>({t('alerts.unavailable', { channel: t('alerts.whatsapp') })})</small>}
            </label>
          </fieldset>
          <label className="field">
            {t('alerts.address')} / {t('alerts.phone')}
            <input name="address" required maxLength={200} autoComplete="email" />
          </label>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 6 }}>
            <legend style={{ fontWeight: 600, marginBottom: 6 }}>{t('alerts.scope')}</legend>
            {tour && <label className="choice">
              <input type="radio" name="scope" value="one" defaultChecked /> {t('alerts.scopeOne', { name: tour.name_original })}</label>}
            <label className="choice">
              <input type="radio" name="scope" value="india" defaultChecked={!tour} /> {t('alerts.scopeIndia')}</label>
            <label className="choice">
              <input type="radio" name="scope" value="all" /> {t('alerts.scopeAll')}</label>
          </fieldset>
          <label className="choice">
            <input type="checkbox" name="consent" required /> {t('alerts.consent')}
          </label>
          <button className="btn btn-primary" type="submit" disabled={!email && !wa}>{t('alerts.submit')}</button>
        </form>

        <div className="panel">
          <h2 style={{ fontSize: 'var(--step-1)' }}>{t('alerts.push')}</h2>
          {push
            ? <PushSubscribe lang={lang} tournamentId={tour?.id ?? null} vapidKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!}
                labels={{ button: t('alerts.submit'), ok: t('alerts.okPush'), error: t('alerts.error') }} />
            : <p>{t('alerts.unavailable', { channel: t('alerts.push') })}</p>}
        </div>
      </div>
    </>
  );
}
