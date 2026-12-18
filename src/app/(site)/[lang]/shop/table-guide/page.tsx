import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DEFAULT_LANG, getT, isLang, LANG_CODES } from '@/lib/i18n';
import { getTableGuide } from '@/lib/shop-guide';
import { TableGuide } from '@/components/shop/TableGuide';

const PATH = '/shop/table-guide';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { guide } = getTableGuide(lang);
  return {
    title: `${getT(lang)('shop.tableGuide')} · ${getT(lang)('nav.shop')}`, description: guide.lede,
    alternates: { canonical: `/${lang}${PATH}`, languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}${PATH}`]), ['x-default', `/${DEFAULT_LANG}${PATH}`]]) },
  };
}

export default async function TableGuidePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <TableGuide lang={lang} t={getT(lang)} />;
}
