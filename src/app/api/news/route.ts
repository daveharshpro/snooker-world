import { after, NextResponse, type NextRequest } from 'next/server';
import { newsIsStale, refreshNews } from '@/lib/news/ingest';
import { isOrg } from '@/lib/news/orgs';
import { isCategory, isWhen, listNews } from '@/lib/news/query';

export const dynamic = 'force-dynamic';

/**
 * GET /api/news
 *   ?category=news|results|rankings|opinion
 *   &region=india|global
 *   &org=wpbsa|ibsf
 *   &when=today|week|month|2025  (any year)
 *   &page=1&limit=24            (limit up to 100)
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const category = p.get('category');
  const region = p.get('region');
  const org = p.get('org');
  const when = p.get('when');
  if (when && !isWhen(when)) return NextResponse.json({ error: 'Unknown date filter' }, { status: 400 });
  if (org && !isOrg(org)) return NextResponse.json({ error: 'Unknown org' }, { status: 400 });
  if (category && !isCategory(category)) return NextResponse.json({ error: 'Unknown category' }, { status: 400 });
  if (region && region !== 'india' && region !== 'global') return NextResponse.json({ error: 'Unknown region' }, { status: 400 });

  const int = (name: string, fallback: number, max: number) => Math.min(max, Math.max(1, Math.floor(Number(p.get(name))) || fallback));
  const page = int('page', 1, 1000);
  const limit = int('limit', 24, 100);

  if (await newsIsStale()) after(refreshNews);
  const { items, total } = await listNews({
    category: category && isCategory(category) ? category : undefined,
    region: (region as 'india' | 'global' | null) ?? undefined,
    org: isOrg(org) ? org : undefined,
    when: when ?? undefined,
    limit, offset: (page - 1) * limit,
  });
  return NextResponse.json(
    { page, limit, total, pages: Math.ceil(total / limit), items },
    { headers: { 'Cache-Control': 'public, max-age=60' } },
  );
}
