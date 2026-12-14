import { after, NextResponse, type NextRequest } from 'next/server';
import { liveIsStale, refreshLive } from '@/lib/live/ingest';
import { listLiveEvents, liveMatches, liveVersion } from '@/lib/live/query';
import { isOrg } from '@/lib/news/orgs';

export const dynamic = 'force-dynamic';

/**
 * GET /api/live            matches being played now and running/upcoming events
 *   ?org=wpbsa|ibsf
 *   ?version=1             only the page fingerprint (used by open pages to know when to redraw)
 * Each call also starts a fresh read from the scoring services when one is due.
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const org = p.get('org');
  if (org && !isOrg(org)) return NextResponse.json({ error: 'Unknown org' }, { status: 400 });
  if (await liveIsStale()) after(refreshLive);
  const version = await liveVersion();
  if (p.get('version')) return NextResponse.json({ version }, { headers: { 'Cache-Control': 'no-store' } });
  const o = isOrg(org) ? org : undefined;
  const [live, events] = await Promise.all([liveMatches(o), listLiveEvents(o)]);
  return NextResponse.json({ version, live, events }, { headers: { 'Cache-Control': 'public, max-age=15' } });
}
