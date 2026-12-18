import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DEFAULT_LANG, getT, isLang, LANG_CODES } from '@/lib/i18n';
import { ShopView } from '@/components/shop/ShopView';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getT(lang);
  return {
    title: t('nav.shop'), description: t('shop.intro'),
    alternates: { canonical: `/${lang}/shop`, languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}/shop`]), ['x-default', `/${DEFAULT_LANG}/shop`]]) },
  };
}

export default async function ShopPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <ShopView lang={lang} tab="all" t={getT(lang)} />;
}
