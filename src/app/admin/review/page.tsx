import Link from 'next/link';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';

export default async function ReviewQueue({ searchParams }: { searchParams: Promise<{ rejected?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const sql = db();
  const windows = await sql<{ id: string; status: string; name: string; closes_at: Date | null; source: string; detected_at: Date; note: string | null }[]>`
    SELECT w.id, w.verify_status AS status, t.name_original AS name, w.closes_at, s.name AS source, w.detected_at, w.review_note AS note
      FROM registration_windows w JOIN tournaments t ON t.id = w.tournament_id JOIN sources s ON s.id = w.source_id
     WHERE w.verify_status IN ('detected','pending_review','changed_needs_review')
     ORDER BY (w.verify_status = 'changed_needs_review') DESC, w.closes_at ASC NULLS LAST`;
  const tours = await sql<{ id: string; name: string; starts_on: Date | null; note: string | null; source: string | null }[]>`
    SELECT t.id, t.name_original AS name, t.starts_on, t.review_note AS note, s.name AS source
      FROM tournaments t LEFT JOIN sources s ON s.id = t.source_id
     WHERE t.verify_status = 'pending_review' AND NOT EXISTS (SELECT 1 FROM registration_windows w WHERE w.tournament_id = t.id)
     ORDER BY t.starts_on NULLS LAST`;
  const live = await sql<{ id: string; name: string; closes_at: Date | null; verified_at: Date | null }[]>`
    SELECT w.id, t.name_original AS name, w.closes_at, w.verified_at FROM registration_windows w JOIN tournaments t ON t.id = w.tournament_id
     WHERE w.verify_status = 'verified' ORDER BY w.closes_at DESC NULLS LAST LIMIT 50`;
  const label: Record<string, string> = { detected: 'Auto-detected', pending_review: 'Waiting for review', changed_needs_review: 'CHANGED since verified' };
  return (
    <>
      <h1 className="page-title">Review queue</h1>
      {sp.rejected && <p className="flash ok" role="status">Entry rejected.</p>}
      <p className="lede">Nothing appears on the public site until an admin opens the evidence, checks every field against the organiser’s own page, and verifies it.</p>

      <h2>Entry windows ({windows.length})</h2>
      {windows.length === 0 ? <p className="empty">Queue is empty.</p> : (
        <table className="plain"><thead><tr><th>Tournament</th><th>State</th><th>Deadline (UTC)</th><th>Found on</th><th>Note</th></tr></thead>
          <tbody>{windows.map((w) => (
            <tr key={w.id}>
              <td><Link href={`/admin/review/w/${w.id}`}>{w.name}</Link></td>
              <td><span className={`chip ${w.status === 'changed_needs_review' ? 'closing_soon' : 'pending'}`}>{label[w.status]}</span></td>
              <td>{w.closes_at?.toISOString().replace('T', ' ').slice(0, 16) ?? '—'}</td>
              <td>{w.source}</td><td style={{ maxWidth: 360 }}>{w.note?.slice(0, 160)}</td>
            </tr>))}</tbody></table>
      )}

      <h2 style={{ marginTop: 'var(--space-8)' }}>Tournaments to confirm ({tours.length})</h2>
      <p className="lede">Found in the news or on non-official pages. Find the official notice, then add the entry window.</p>
      {tours.length === 0 ? <p className="empty">None.</p> : (
        <table className="plain"><thead><tr><th>Tournament</th><th>Reported start</th><th>Reported by</th><th>Note</th></tr></thead>
          <tbody>{tours.map((t) => (
            <tr key={t.id}><td><Link href={`/admin/review/t/${t.id}`}>{t.name}</Link></td>
              <td>{t.starts_on ? new Date(t.starts_on).toISOString().slice(0, 10) : '—'}</td><td>{t.source ?? '—'}</td>
              <td style={{ maxWidth: 360 }}>{t.note?.slice(0, 160)}</td></tr>))}</tbody></table>
      )}

      <h2 style={{ marginTop: 'var(--space-8)' }}>Verified entries</h2>
      {live.length === 0 ? <p className="empty">None yet.</p> : (
        <table className="plain"><thead><tr><th>Tournament</th><th>Deadline (UTC)</th><th>Verified</th></tr></thead>
          <tbody>{live.map((w) => (
            <tr key={w.id}><td><Link href={`/admin/review/w/${w.id}`}>{w.name}</Link></td>
              <td>{w.closes_at?.toISOString().slice(0, 16).replace('T', ' ') ?? '—'}</td><td>{w.verified_at?.toISOString().slice(0, 10)}</td></tr>))}</tbody></table>
      )}
    </>
  );
}
