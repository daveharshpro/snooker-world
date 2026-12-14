import { after, NextResponse, type NextRequest } from 'next/server';
import { mediaIsStale, refreshMedia } from '@/lib/media/ingest';
import { isVideoCategory, listVideos } from '@/lib/media/query';
import { isOrg } from '@/lib/news/orgs';

export const dynamic = 'force-dynamic';

/**
 * GET /api/videos
 *   ?category=live|highlights|full|interviews|coaching|shorts
 *   &live=1                     (only streams that are live right now)
 *   &region=india|global  &org=wpbsa|ibsf  &page=1&limit=24  (limit up to 100)
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const category = p.get('category'), region = p.get('region'), org = p.get('org');
  if (category && !isVideoCategory(category)) return NextResponse.json({ error: 'Unknown category' }, { status: 400 });
  if (region && region !== 'india' && region !== 'global') return NextResponse.json({ error: 'Unknown region' }, { status: 400 });
  if (org && !isOrg(org)) return NextResponse.json({ error: 'Unknown org' }, { status: 400 });
  const int = (name: string, fallback: number, max: number) => Math.min(max, Math.max(1, Math.floor(Number(p.get(name))) || fallback));
  const page = int('page', 1, 1000), limit = int('limit', 24, 100);

  if (await mediaIsStale()) after(refreshMedia);
  const { items, total } = await listVideos({
    category: isVideoCategory(category) ? category : undefined, liveNow: p.get('live') === '1',
    region: (region as 'india' | 'global' | null) ?? undefined, org: isOrg(org) ? org : undefined,
    limit, offset: (page - 1) * limit,
  });
  return NextResponse.json({ page, limit, total, pages: Math.ceil(total / limit), items }, { headers: { 'Cache-Control': 'public, max-age=60' } });
}
