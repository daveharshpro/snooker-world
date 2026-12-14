import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getT, isLang } from '@/lib/i18n';
import type { Metadata } from 'next';

/** Tabs built in later phases. They exist now so the navigation is complete. */
const LATER = ['calendar', 'shop'] as const;

export function generateStaticParams() {
  return LATER.map((section) => ({ section }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ lang: string; section: string }> }): Promise<Metadata> {
  const { lang, section } = await params;
  return isLang(lang) ? { title: getT(lang)(`nav.${section}`), robots: { index: false } } : {};
}

export default async function Later({ params }: { params: Promise<{ lang: string; section: string }> }) {
  const { lang, section } = await params;
  if (!isLang(lang) || !(LATER as readonly string[]).includes(section)) notFound();
  const t = getT(lang);
  return (
    <>
      <h1 className="page-title">{t(`nav.${section}`)}</h1>
      <div className="panel soon">
        <h2>{t('soon.title')}</h2>
        <p className="lede">{t('soon.body')}</p>
        <div className="loader" role="img" aria-label={t('soon.title')}><span className="pocket" /><span className="ball" /></div>
        <Link className="btn btn-primary" href={`/${lang}/registration`}>{t('nav.registration')}</Link>
      </div>
    </>
  );
}
