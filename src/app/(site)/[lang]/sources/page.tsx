import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { getT, isLang, type Lang } from '@/lib/i18n';
import { fmtRelative, hostOf } from '@/lib/format';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? { title: getT(lang)('sources.title') } : {};
}

export default async function SourcesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const sources = await db()<{
    slug: string; name: string; kind: string; region: string; homepage_url: string; active: boolean;
    is_official: boolean; url_verified_at: Date | null; last_success_at: Date | null; consecutive_errors: number;
  }[]>`
    SELECT slug, name, kind, region, homepage_url, active, is_official, url_verified_at, last_success_at, consecutive_errors
      FROM sources
     ORDER BY is_official DESC, region, name`;

  return (
    <>
      <h1 className="page-title">{t('sources.title')}</h1>
      <p className="lede">{t('sources.intro')}</p>
      <section className="panel" aria-labelledby="how-h" style={{ marginBottom: 'var(--space-8)' }} id="corrections">
        <h2 id="how-h" style={{ fontSize: 'var(--step-1)' }}>{t('sources.title')}</h2>
        <ol className="steps">
          {['how1', 'how2', 'how3', 'how4', 'how5'].map((k) => <li key={k}>{t(`sources.${k}`)}</li>)}
        </ol>
      </section>
      <div className="table-wrap" style={{ background: 'transparent' }}>
        <table className="plain">
          <caption className="sr-only">{t('sources.title')}</caption>
          <thead>
            <tr><th scope="col">{t('sources.name')}</th><th scope="col">{t('sources.kind')}</th><th scope="col">{t('reg.fRegion')}</th>
              <th scope="col">{t('sources.lastFetch')}</th><th scope="col">{t('sources.state')}</th></tr>
          </thead>
          <tbody>
            {sources.map((s) => (
              <tr key={s.slug}>
                <td><a href={s.homepage_url} target="_blank" rel="noopener noreferrer" className="external">{s.name}</a><br /><small>{hostOf(s.homepage_url)}</small></td>
                <td>{t(`sources.kinds.${s.kind}`)}{s.is_official ? ` · ${t('src.official')}` : ''}</td>
                <td>{t(`region.${s.region}`)}</td>
                <td>{s.last_success_at ? fmtRelative(s.last_success_at, lang) : t('sources.never')}</td>
                <td>{s.active ? <span className="chip open">{t('sources.active')}</span> : <span className="chip pending">{t('sources.pending')}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
