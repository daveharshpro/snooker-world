import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';
import { DEFAULT_LANG, LANG_CODES } from '@/lib/i18n';
import { chapterSlugs } from '@/lib/learn/course';
import { CATEGORIES } from '@/lib/shop';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.SITE_URL ?? 'http://localhost:3000';
  const alt = (path: string) => ({ languages: Object.fromEntries(LANG_CODES.map((l) => [l, `${site}/${l}${path}`])) });
  const tours = await db()<{ slug: string; updated_at: Date }[]>`
    SELECT slug, updated_at FROM tournaments WHERE verify_status IN ('verified','changed_needs_review')`;
  const pages = ['', '/registration', '/news', '/videos', '/social', '/sources', '/calendar', '/learn', ...chapterSlugs().map((c) => `/learn/${c}`), '/shop', '/shop/table-guide', ...CATEGORIES.map((c) => `/shop/${c}`)];
  return [
    ...pages.map((p) => ({ url: `${site}/${DEFAULT_LANG}${p}`, alternates: alt(p), changeFrequency: 'hourly' as const })),
    ...tours.map((t) => ({ url: `${site}/${DEFAULT_LANG}/tournaments/${t.slug}`, lastModified: t.updated_at, alternates: alt(`/tournaments/${t.slug}`) })),
  ];
}
