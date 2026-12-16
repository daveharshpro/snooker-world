import Link from 'next/link';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';

export default async function Dashboard() {
  await requireStaff();
  const sql = db();
  const [counts] = await sql<{ queue: number; changed: number; tq: number; live: number; srcPending: number; srcErr: number; gaps: number }[]>`
    SELECT (SELECT count(*) FROM registration_windows WHERE verify_status IN ('detected','pending_review'))::int AS queue,
           (SELECT count(*) FROM registration_windows WHERE verify_status = 'changed_needs_review')::int AS changed,
           (SELECT count(*) FROM tournaments t WHERE verify_status = 'pending_review'
              AND NOT EXISTS (SELECT 1 FROM registration_windows w WHERE w.tournament_id = t.id))::int AS tq,
           (SELECT count(*) FROM public_registration WHERE status <> 'closed')::int AS live,
           (SELECT count(*) FROM sources WHERE is_official AND url_verified_at IS NULL)::int AS "srcPending",
           (SELECT count(*) FROM sources WHERE active AND consecutive_errors > 0)::int AS "srcErr",
           (SELECT count(*) FROM coverage_checks WHERE is_gap AND resolved_at IS NULL)::int AS gaps`;
  const health = await sql<{ name: string; slug: string; last_fetch_at: Date | null; last_success_at: Date | null; consecutive_errors: number }[]>`
    SELECT name, slug, last_fetch_at, last_success_at, consecutive_errors FROM sources WHERE active ORDER BY consecutive_errors DESC, name`;
  const tiles: [string, number, string][] = [
    ['Entry windows waiting for review', counts.queue, '/admin/review'],
    ['Changes detected on live entries', counts.changed, '/admin/review'],
    ['Tournaments to confirm', counts.tq, '/admin/review'],
    ['Live entries on the site', counts.live, '/en/registration'],
    ['Official sources awaiting your URL check', counts.srcPending, '/admin/sources'],
    ['Active sources with fetch errors', counts.srcErr, '/admin/sources'],
    ['Open coverage gaps', counts.gaps, '/admin/review'],
  ];
  return (
    <>
      <h1 className="page-title">Dashboard</h1>
      <div style={{ display: 'grid', gap: 'var(--space-4)', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', marginBottom: 'var(--space-8)' }}>
        {tiles.map(([label, n, href]) => (
          <Link key={label} href={href} className="panel" style={{ textDecoration: 'none' }}>
            <div className="score" style={{ font: '600 var(--step-3)/1 var(--font-score)', color: 'var(--accent-text)', fontVariantNumeric: 'tabular-nums' }}>{n}</div>
            <div>{label}</div>
          </Link>
        ))}
      </div>
      <h2>Source health</h2>
      {health.length === 0 ? <p className="empty">No sources are active yet. Check official URLs on the Sources page to switch them on.</p> : (
        <table className="plain"><thead><tr><th>Source</th><th>Last fetch</th><th>Last success</th><th>Errors in a row</th></tr></thead>
          <tbody>{health.map((h) => (
            <tr key={h.slug}><td>{h.name}</td><td>{h.last_fetch_at?.toISOString() ?? 'never'}</td>
              <td>{h.last_success_at?.toISOString() ?? 'never'}</td>
              <td>{h.consecutive_errors > 0 ? <span className="chip closing_soon">{h.consecutive_errors}</span> : 0}</td></tr>))}
          </tbody></table>
      )}
    </>
  );
}
