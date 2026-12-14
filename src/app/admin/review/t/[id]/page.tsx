import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { saveTournament, addWindowToTournament, verifyTournamentOnly, addDocument, scanDocuments, reviewDocument, trackNow, revertUpdate } from '../../../actions';
import { claudeConfigured } from '@/lib/tracking/extract';
import { DOC_KINDS, listDocuments } from '@/lib/documents';
import { TournamentFields, Flash, Field, iso } from '../../shared';

export default async function ReviewTournament({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>>;
}) {
  const staff = await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sp = await searchParams;
  const sql = db();
  const [t] = await sql`SELECT t.*, s.name AS source_name FROM tournaments t LEFT JOIN sources s ON s.id = t.source_id WHERE t.id = ${id}`;
  if (!t) notFound();
  const evidence = await sql`SELECT * FROM field_evidence WHERE entity_type = 'tournament' AND entity_id = ${id} ORDER BY captured_at`;
  const official = await sql<{ slug: string; name: string }[]>`SELECT slug, name FROM sources WHERE is_official AND active ORDER BY name`;
  const canEdit = staff.role === 'admin' || staff.role === 'editor';
  const docs = await listDocuments(id, true);
  const updates = await sql<{ id: string; window_id: string | null; field: string; old_value: string | null; new_value: string | null; evidence_url: string | null; evidence_quote: string | null; quote_verified: boolean; status: string; created_at: Date }[]>`
    SELECT id::text, window_id, field, old_value, new_value, evidence_url, evidence_quote, quote_verified, status, created_at
      FROM tournament_updates WHERE tournament_id = ${id} ORDER BY created_at DESC, id DESC LIMIT 60`;
  const claude = claudeConfigured();
  const kindLabel: Record<string, string> = { entry_form: 'Entry form', prospectus: 'Prospectus / invitation', rules: 'Rules & regulations', schedule: 'Schedule / draw', circular: 'Circular / notice', eligibility: 'Eligibility', other: 'Other' };
  const path = `/admin/review/t/${id}`;
  return (
    <>
      <p><Link href="/admin/review">← Review queue</Link></p>
      <h1 className="page-title">{t.name_original}</h1>
      <p className="lede">Status: <strong>{t.verify_status}</strong> · reported by {t.source_name ?? 'unknown'}</p>
      <Flash sp={sp} />
      {t.review_note && <div className="panel" style={{ marginBottom: 'var(--space-6)', whiteSpace: 'pre-wrap' }}><strong>Research note:</strong> {t.review_note}</div>}
      <div className="grid2">
        <TournamentFields t={t} back={path} action={saveTournament} canEdit={canEdit} />
        <div style={{ display: 'grid', gap: 'var(--space-6)', alignContent: 'start' }}>
          <section className="panel">
            <h2 style={{ fontSize: 'var(--step-1)' }}>Evidence so far</h2>
            <ul style={{ paddingLeft: '1.2em' }}>{evidence.map((e) => (
              <li key={e.id}><strong>{e.field_name}</strong>: {e.value_text}<br /><small>{e.evidence_excerpt}</small><br />
                <a href={e.evidence_url} target="_blank" rel="noopener noreferrer" className="external">evidence</a> · captured {iso(e.captured_at).slice(0, 10)}</li>))}</ul>
          </section>
          {canEdit && (
            <form action={addWindowToTournament} className="panel" style={{ display: 'grid', gap: 8 }}>
              <h2 style={{ fontSize: 'var(--step-1)' }}>Found the official entry notice?</h2>
              <input type="hidden" name="id" value={id} />
              <label className="field">Official source
                <select name="source_slug">{official.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
              <Field label="Link to the organiser’s entry notice (https://)" name="source_url" />
              {official.length === 0 && <p><small>No official sources are switched on yet. Check them on the Sources page first.</small></p>}
              <button className="btn btn-primary" type="submit" disabled={official.length === 0}>Add entry window</button>
            </form>
          )}
          {staff.role === 'admin' && (
            <form action={verifyTournamentOnly} className="panel" style={{ display: 'grid', gap: 8 }}>
              <h2 style={{ fontSize: 'var(--step-1)' }}>Publish the tournament page only</h2>
              <p style={{ margin: 0 }}>For events with no public entry (e.g. entries through state associations). Needs the official page link.</p>
              <input type="hidden" name="id" value={id} />
              <label style={{ display: 'flex', gap: 8, minHeight: 44 }}><input type="checkbox" name="check_tournament" /> Name, level, dates and venue match the official page</label>
              <button className="btn btn-primary" type="submit">Verify tournament</button>
            </form>
          )}
        </div>
      </div>

      <section id="tracking" className="panel" style={{ marginTop: 'var(--space-8)', display: 'grid', gap: 'var(--space-4)' }}>
        <h2 style={{ fontSize: 'var(--step-1)', margin: 0 }}>Automatic tracking</h2>
        <p style={{ margin: 0 }}>
          Every 2 hours the portal re-reads this tournament’s official page, entry notices, registration page and PDFs.
          When they change, the new details are read and {['verified', 'changed_needs_review'].includes(t.verify_status) ? 'applied to the live page' : 'filled in here for you to check'}.
          Each change below shows the official words it came from; use Undo if one is wrong.
        </p>
        <p style={{ margin: 0 }}>
          <strong>Status:</strong> {t.event_status} · <strong>Last read:</strong> {t.tracked_at ? iso(t.tracked_at).slice(0, 16).replace('T', ' ') : 'not yet'}
          {t.auto_updated_at && <> · <strong>Last change:</strong> {iso(t.auto_updated_at).slice(0, 16).replace('T', ' ')}</>}
        </p>
        {!claude && <p className="note-missing" style={{ margin: 0 }}>Not active: Claude isn’t set up on the server. Run <code>ant auth login</code> or add ANTHROPIC_API_KEY to .env.local.</p>}
        {t.track_error && <p className="note-missing" style={{ margin: 0 }}>Last run: {t.track_error}</p>}
        {sp.note && <p role="status" style={{ margin: 0 }}><strong>{sp.note}</strong></p>}
        {canEdit && claude && (
          <form action={trackNow}><input type="hidden" name="id" value={id} />
            <button className="btn btn-ghost" type="submit">Check official sources now</button></form>
        )}
        {updates.length > 0 && (
          <div className="table-wrap"><table className="plain">
            <thead><tr><th>When</th><th>What</th><th>Change</th><th>Official words</th><th>State</th></tr></thead>
            <tbody>{updates.map((u) => (
              <tr key={u.id}>
                <td>{iso(u.created_at).slice(0, 16).replace('T', ' ')}</td>
                <td>{u.field}</td>
                <td style={{ overflowWrap: 'anywhere' }}>{u.old_value ? <><s>{u.old_value}</s> → </> : null}{u.new_value}</td>
                <td style={{ overflowWrap: 'anywhere' }}>{u.evidence_quote && <q>{u.evidence_quote}</q>}{u.evidence_url && <><br /><a href={u.evidence_url} target="_blank" rel="noopener noreferrer" className="external">source</a>{u.quote_verified ? ' · found on page' : ' · from PDF'}</>}</td>
                <td>
                  {u.status === 'applied' ? 'On the site' : u.status === 'suggested' ? 'Waiting for you' : 'Undone'}
                  {canEdit && u.status === 'applied' && u.field !== 'new_entry_window' && (
                    <form action={revertUpdate}><input type="hidden" name="update_id" value={u.id} /><button className="linkbtn" type="submit">Undo</button></form>
                  )}
                  {u.status === 'suggested' && u.window_id && <><br /><Link href={`/admin/review/w/${u.window_id}`}>Check entry →</Link></>}
                </td>
              </tr>))}
            </tbody>
          </table></div>
        )}
      </section>

      <section id="documents" className="panel" style={{ marginTop: 'var(--space-8)', display: 'grid', gap: 'var(--space-4)' }}>
        <h2 style={{ fontSize: 'var(--step-1)', margin: 0 }}>Important documents ({docs.filter((d) => d.status === 'approved').length} on the site)</h2>
        <p style={{ margin: 0 }}>Entry forms, prospectus, rules, schedules and circulars. Visitors see approved ones on the tournament page.
          Only add documents published by the organiser or federation.</p>
        {sp.note && <p role="status" style={{ margin: 0 }}><strong>{sp.note}</strong></p>}
        {canEdit && (
          <form action={scanDocuments}>
            <input type="hidden" name="tournament_id" value={id} />
            <button className="btn btn-ghost" type="submit">Find documents on the official pages</button>
          </form>
        )}
        {docs.length > 0 && (
          <div className="table-wrap"><table className="plain">
            <thead><tr><th>Document</th><th>Type</th><th>Status</th>{canEdit && <th>Action</th>}</tr></thead>
            <tbody>{docs.map((d) => (
              <tr key={d.id}>
                <td colSpan={canEdit ? 4 : 1} style={{ padding: 0 }}>
                  <form action={reviewDocument} style={{ display: 'grid', gridTemplateColumns: canEdit ? 'minmax(200px, 2fr) minmax(140px, 1fr) 90px auto' : '1fr', gap: 8, alignItems: 'center', padding: '8px 0' }}>
                    <input type="hidden" name="id" value={d.id} /><input type="hidden" name="tournament_id" value={id} />
                    <span style={{ display: 'grid', gap: 4 }}>
                      {canEdit ? <input name="title" defaultValue={d.title} maxLength={200} aria-label="Document name" /> : <b>{d.title}</b>}
                      <small><a href={d.url} target="_blank" rel="noopener noreferrer" className="external">{d.url_host} · {d.file_type}</a>
                        {d.found_on && <> · found on the official page</>}</small>
                    </span>
                    {canEdit ? (
                      <select name="kind" defaultValue={d.kind} aria-label="Type">{DOC_KINDS.map((k) => <option key={k} value={k}>{kindLabel[k]}</option>)}</select>
                    ) : <span>{kindLabel[d.kind]}</span>}
                    <span>{d.status === 'approved' ? 'On the site' : d.status === 'suggested' ? 'Suggested' : 'Hidden'}</span>
                    {canEdit && (
                      <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="btn btn-primary" name="status" value="approved" type="submit">{d.status === 'approved' ? 'Save' : 'Approve'}</button>
                        {d.status !== 'hidden' && <button className="btn btn-ghost" name="status" value="hidden" type="submit">Hide</button>}
                      </span>
                    )}
                  </form>
                </td>
              </tr>))}
            </tbody>
          </table></div>
        )}
        {canEdit && (
          <form action={addDocument} style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', alignItems: 'end' }}>
            <input type="hidden" name="tournament_id" value={id} />
            <label className="field">Document name<input name="title" required maxLength={200} placeholder="e.g. Entry form – Junior U-18" /></label>
            <label className="field">Link (https://)<input name="url" required maxLength={1000} placeholder="https://…/entry-form.pdf" /></label>
            <label className="field">Type<select name="kind" defaultValue="">
              <option value="">Guess from the name</option>{DOC_KINDS.map((k) => <option key={k} value={k}>{kindLabel[k]}</option>)}</select></label>
            <button className="btn btn-primary" type="submit">Add document</button>
          </form>
        )}
      </section>
    </>
  );
}
