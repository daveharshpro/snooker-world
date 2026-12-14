import { notFound } from 'next/navigation';
import { getT, isLang, type Lang } from '@/lib/i18n';
import { cleanFilters, listRegistration } from '@/lib/registration';
import { feeText, placeLabel } from '@/components/RegistrationCard';
import { fmtDateRange, fmtDateTime } from '@/lib/format';
import { PrintButton } from './PrintButton';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false } };

export default async function PrintView({ params, searchParams }: {
  params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const entries = await listRegistration(lang, cleanFilters(await searchParams));
  return (
    <>
      <h1 className="page-title">{t('print.title')}</h1>
      <p className="lede">{t('print.generated', { date: fmtDateTime(new Date(), lang)! })}</p>
      <p className="no-print"><PrintButton label={t('reg.print')} /></p>
      <div className="table-wrap">
        <table className="reg">
          <thead>
            <tr>
              <th scope="col">{t('reg.tournament')}</th><th scope="col">{t('reg.deadline')}</th><th scope="col">{t('reg.fee')}</th>
              <th scope="col">{t('reg.eventDates')}</th><th scope="col">{t('reg.eligibility')}</th><th scope="col">{t('reg.register')}</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => {
              const fee = feeText(e, t, lang);
              return (
                <tr key={e.id}>
                  <td><strong>{e.tournament_name}</strong><br />{t(`level.${e.level}`)} · {placeLabel(e, lang)}<br />{e.organiser}</td>
                  <td className="num">{fmtDateTime(e.closes_at, lang) ?? t('ui.unverified')}</td>
                  <td className="num">{fee.main ?? t('ui.unverified')}{fee.sub && <><br />{fee.sub}</>}</td>
                  <td className="num">{fmtDateRange(e.starts_on, e.ends_on, lang) ?? t('ui.unverified')}</td>
                  <td>{e.eligibility ?? '—'}</td>
                  <td>{e.official_register_url ? <a href={e.official_register_url}>{e.official_register_url}</a> : t('reg.registerMissing')}
                    <br /><small>{t('src.source')}: {e.source_name}</small></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
