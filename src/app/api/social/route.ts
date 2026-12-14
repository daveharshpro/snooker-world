import { after, NextResponse, type NextRequest } from 'next/server';
import { mediaIsStale, refreshMedia } from '@/lib/media/ingest';
import { isSocialGroup, isSocialPlatform, listSocial } from '@/lib/media/query';
import { isOrg } from '@/lib/news/orgs';

export const dynamic = 'force-dynamic';

/**
 * GET /api/social
 *   ?group=players|official|media|clips
 *   &platform=bluesky|instagram|x|facebook|tiktok|youtube
 *   &region=india|global  &org=wpbsa|ibsf  &page=1&limit=30  (limit up to 100)
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const group = p.get('group'), platform = p.get('platform'), region = p.get('region'), org = p.get('org');
  if (group && !isSocialGroup(group)) return NextResponse.json({ error: 'Unknown group' }, { status: 400 });
  if (platform && !isSocialPlatform(platform)) return NextResponse.json({ error: 'Unknown platform' }, { status: 400 });
  if (region && region !== 'india' && region !== 'global') return NextResponse.json({ error: 'Unknown region' }, { status: 400 });
  if (org && !isOrg(org)) return NextResponse.json({ error: 'Unknown org' }, { status: 400 });
  const int = (name: string, fallback: number, max: number) => Math.min(max, Math.max(1, Math.floor(Number(p.get(name))) || fallback));
  const page = int('page', 1, 1000), limit = int('limit', 30, 100);

  if (await mediaIsStale()) after(refreshMedia);
  const { items, total } = await listSocial({
    group: isSocialGroup(group) ? group : undefined, platform: platform ?? undefined,
    region: (region as 'india' | 'global' | null) ?? undefined, org: isOrg(org) ? org : undefined,
    limit, offset: (page - 1) * limit,
  });
  return NextResponse.json({ page, limit, total, pages: Math.ceil(total / limit), items }, { headers: { 'Cache-Control': 'public, max-age=60' } });
}
