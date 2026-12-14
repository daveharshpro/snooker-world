import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getT, isLang, type Lang } from '@/lib/i18n';
import { searchTournaments } from '@/lib/registration';
import { fmtDate } from '@/lib/format';
import { chosenOrg } from '@/lib/org';
import { OrgBanner } from '@/components/OrgBanner';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false } };

export default async function SearchPage({ params, searchParams }: {
  params: Promise<{ lang: string }>; searchParams: Promise<{ q?: string; org?: string }>;
}) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getT(lang);
  const sp = await searchParams;
  const q = (sp.q ?? '').toString().slice(0, 80);
  const org = await chosenOrg(sp);
  const results = q ? await searchTournaments(q, 30, org) : [];
  return (
    <>
      <h1 className="page-title">{t('nav.search')}</h1>
      <OrgBanner org={org} path={`/${lang}/search${q ? `?q=${encodeURIComponent(q)}` : ''}`} text={(code) => t('ui.showingOrg', { org: code })} allLabel={t('ui.showAll')} />
      <form role="search" className="filters" action={`/${lang}/search`}>
        <label className="field" style={{ maxWidth: 520 }}>
          {t('ui.searchLabel')}
          <input name="q" type="search" defaultValue={q} placeholder={t('ui.searchPlaceholder')} maxLength={80} />
        </label>
        <button className="btn btn-primary" type="submit" style={{ marginTop: 'var(--space-3)' }}>{t('ui.searchButton')}</button>
      </form>
      {q && (results.length === 0 ? <p role="status">{t('ui.noResults', { q })}</p> : (
        <ul role="list" style={{ display: 'grid', gap: 'var(--space-3)', padding: 0, listStyle: 'none' }}>
          {results.map((r) => (
            <li key={r.slug} className="panel" style={{ padding: 'var(--space-4)' }}>
              <Link href={`/${lang}/tournaments/${r.slug}`} style={{ fontWeight: 600 }}>{r.name_original}</Link>
              <div style={{ color: 'var(--muted-foreground)' }}>
                {t(`level.${r.level}`)} · {t(`region.${r.region}`)}{r.city ? ` · ${r.city}` : ''}{r.starts_on ? ` · ${fmtDate(r.starts_on, lang)}` : ''}
              </div>
            </li>
          ))}
        </ul>
      ))}
    </>
  );
}
