import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DEFAULT_LANG, getT, isLang, LANG_CODES } from '@/lib/i18n';
import { CATEGORIES, isCategory } from '@/lib/shop';
import { ShopView } from '@/components/shop/ShopView';

export function generateStaticParams() {
  return CATEGORIES.map((cat) => ({ cat }));
}
export const dynamicParams = false;

type Params = Promise<{ lang: string; cat: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, cat } = await params;
  if (!isLang(lang) || !isCategory(cat)) return {};
  const t = getT(lang);
  const path = `/shop/${cat}`;
  return {
    title: `${t(`shop.cat.${cat}`)} · ${t('nav.shop')}`, description: t(`shop.catIntro.${cat}`),
    alternates: { canonical: `/${lang}${path}`, languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}${path}`]), ['x-default', `/${DEFAULT_LANG}${path}`]]) },
  };
}

export default async function ShopCategoryPage({ params }: { params: Params }) {
  const { lang, cat } = await params;
  if (!isLang(lang) || !isCategory(cat)) notFound();
  return <ShopView lang={lang} tab={cat} t={getT(lang)} />;
}
