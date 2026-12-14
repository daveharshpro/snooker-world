import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { LANGS } from '@/lib/i18n';
import { translationEnabled } from '@/lib/translate';
import { saveWindow, verifyWindow, rejectWindow, addEvidence, saveTournament, machineTranslate, saveTranslation } from '../../../actions';
import { TournamentFields, Flash, Field, iso } from '../../shared';

export default async function ReviewWindow({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>>;
}) {
  const staff = await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sp = await searchParams;
  const sql = db();
  const [w] = await sql`
    SELECT w.*, s.name AS source_name, s.slug AS source_slug, s.is_official, s.url_verified_at AS source_checked,
           t.organiser_id, o.name AS organiser
      FROM registration_windows w JOIN sources s ON s.id = w.source_id JOIN tournaments t ON t.id = w.tournament_id
      LEFT JOIN organisations o ON o.id = t.organiser_id WHERE w.id = ${id}`;
  if (!w) notFound();
  const [t] = await sql`SELECT * FROM tournaments WHERE id = ${w.tournament_id}`;
  const evidence = await sql`SELECT * FROM field_evidence WHERE entity_type IN ('registration_window','tournament')
      AND entity_id IN (${id}, ${w.tournament_id}) ORDER BY captured_at`;
  const hosts = await sql<{ host: string }[]>`SELECT host FROM official_hosts WHERE organisation_id = ${w.organiser_id}`;
  const translations = await sql`SELECT entity_type, field_name, target_lang, text, provider, review_status, confidence
      FROM translations WHERE (entity_type = 'tournament' AND entity_id = ${String(w.tournament_id)} AND field_name = 'name')
         OR (entity_type = 'registration_window' AND entity_id = ${id} AND field_name = 'eligibility') ORDER BY created_at DESC`;
  const history = await sql`SELECT a.at, a.action, a.reason, a.actor_kind, u.display_name FROM audit_log a LEFT JOIN staff_users u ON u.id = a.actor_id
      WHERE (a.table_name = 'registration_windows' AND a.row_id = ${id}) OR (a.table_name = 'tournaments' AND a.row_id = ${String(w.tournament_id)})
      ORDER BY a.at DESC LIMIT 30`;
  const hostOk = hosts.some((h) => h.host === w.registration_url_host);
  const canEdit = staff.role === 'admin' || staff.role === 'editor';
  const path = `/admin/review/w/${id}`;

  return (
    <>
      <p><Link href="/admin/review">← Review queue</Link></p>
      <h1 className="page-title">{t.name_original}</h1>
      <p className="lede">Status: <strong>{w.verify_status}</strong>{w.verified_at && <> · verified {iso(w.verified_at)}</>} · found on <a href={w.source_url} target="_blank" rel="noopener noreferrer" className="external">{w.source_name}</a></p>
      <Flash sp={sp} />
      {w.review_note && <div className="panel" style={{ marginBottom: 'var(--space-6)', whiteSpace: 'pre-wrap' }}><strong>Research note:</strong> {w.review_note}</div>}

      <div className="grid2">
        <div style={{ display: 'grid', gap: 'var(--space-6)' }}>
          <form action={saveWindow} className="panel" style={{ display: 'grid', gap: 'var(--space-3)' }}>
            <h2 style={{ fontSize: 'var(--step-1)' }}>Entry window</h2>
            <input type="hidden" name="id" value={id} />
            <Field label="Label" name="label" value={w.label} />
            <Field label="Entry opens (ISO, e.g. 2026-12-01T00:00:00+05:30). Leave empty if not announced." name="opens_at" value={iso(w.opens_at)} />
            <Field label="Entry closes (ISO with Z for UTC or +05:30 for IST)" name="closes_at" value={iso(w.closes_at)} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
              <Field label="Entry fee" name="entry_fee_amount" value={w.entry_fee_amount} />
              <Field label="Currency (INR, GBP…)" name="entry_fee_currency" value={w.entry_fee_currency} />
            </div>
            <label className="field">Eligibility (short, in our own words)<textarea name="eligibility" defaultValue={w.eligibility_original ?? ''} maxLength={600} /></label>
            <label className="field">Eligibility language
              <select name="eligibility_lang" defaultValue={w.eligibility_lang ?? 'en'}>
                {LANGS.map((l) => <option key={l.code} value={l.code}>{l.english}</option>)}
              </select>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-3)' }}>
              <Field label="Min age" name="age_min" value={w.age_min} />
              <Field label="Max age" name="age_max" value={w.age_max} />
              <Field label="Age as on (YYYY-MM-DD)" name="age_cutoff_date" value={w.age_cutoff_date ? iso(w.age_cutoff_date).slice(0, 10) : ''} />
            </div>
            <Field label="Organiser’s registration link (https://)" name="registration_url" value={w.registration_url} />
            <p style={{ margin: 0 }}>Link host: <code>{w.registration_url_host ?? '—'}</code> {w.registration_url_host && (hostOk
              ? <span className="chip open">approved for {w.organiser}</span>
              : <span className="chip closing_soon">NOT an approved host for {w.organiser ?? 'this organiser'}</span>)}</p>
            <label className="field">Review note<textarea name="review_note" defaultValue={w.review_note ?? ''} /></label>
            {canEdit && <button className="btn btn-primary" type="submit">Save entry window</button>}
          </form>

          <TournamentFields t={t} back={path} action={saveTournament} canEdit={canEdit} />
        </div>

        <div style={{ display: 'grid', gap: 'var(--space-6)', alignContent: 'start' }}>
          <section className="panel">
            <h2 style={{ fontSize: 'var(--step-1)' }}>Evidence</h2>
            <p>Open each link and compare it with the fields. Our notes are summaries, not the organiser’s words.</p>
            <ul style={{ paddingLeft: '1.2em', display: 'grid', gap: 8 }}>
              <li><a href={w.source_url} target="_blank" rel="noopener noreferrer" className="external">Page where this entry was found</a></li>
              {t.official_url && <li><a href={t.official_url} target="_blank" rel="noopener noreferrer" className="external">Tournament’s official page</a></li>}
              {w.registration_url && <li><a href={w.registration_url} target="_blank" rel="noopener noreferrer" className="external">Registration link</a></li>}
              {evidence.map((e) => (
                <li key={e.id}><strong>{e.field_name}</strong>: {e.value_text}<br />
                  <small>{e.evidence_excerpt}</small><br />
                  <a href={e.evidence_url} target="_blank" rel="noopener noreferrer" className="external">evidence</a>
                  {e.confirmed_at ? <> · confirmed {iso(e.confirmed_at).slice(0, 10)}</> : <> · <em>not yet confirmed</em></>}</li>
              ))}
            </ul>
            {canEdit && (
              <details>
                <summary className="btn btn-ghost">Add evidence</summary>
                <form action={addEvidence} style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <input type="hidden" name="id" value={id} /><input type="hidden" name="entity_type" value="registration_window" />
                  <Field label="Field (e.g. closes_at)" name="field_name" />
                  <Field label="Value" name="value_text" />
                  <Field label="Evidence link" name="evidence_url" />
                  <Field label="Short excerpt (max 300 characters)" name="evidence_excerpt" />
                  <button className="btn btn-primary" type="submit">Add</button>
                </form>
              </details>
            )}
          </section>

          {staff.role === 'admin' && (
            <form action={verifyWindow} className="panel" style={{ display: 'grid', gap: 8 }}>
              <h2 style={{ fontSize: 'var(--step-1)' }}>Verify and publish</h2>
              <input type="hidden" name="id" value={id} />
              {!w.is_official || !w.source_checked ? <p className="flash err">The source ({w.source_name}) is not a checked official source yet. Check it on the Sources page first.</p> : null}
              {[['check_tournament', 'Tournament name, level, dates and venue match the official page'],
                ['check_dates', 'Entry deadline (and opening date, if any) match, including the time zone'],
                ['check_fee', 'Entry fee and currency match'],
                ['check_eligibility', 'Eligibility and age rules match (or are left empty)'],
                ['check_link', 'The registration link opens the organiser’s own entry page']].map(([n, l]) => (
                <label key={n} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', minHeight: 44 }}><input type="checkbox" name={n} style={{ marginTop: 6 }} /> {l}</label>
              ))}
              <button className="btn btn-primary" type="submit">Verify: publish on the site</button>
            </form>
          )}

          {canEdit && w.verify_status !== 'rejected' && (
            <form action={rejectWindow} className="panel" style={{ display: 'grid', gap: 8 }}>
              <h2 style={{ fontSize: 'var(--step-1)' }}>Reject</h2>
              <input type="hidden" name="id" value={id} />
              <Field label="Reason" name="reason" />
              <button className="btn btn-ghost" type="submit">Reject this entry</button>
            </form>
          )}

          <section className="panel">
            <h2 style={{ fontSize: 'var(--step-1)' }}>Translations</h2>
            {translationEnabled()
              ? <form action={machineTranslate}><input type="hidden" name="id" value={id} /><button className="btn btn-ghost" type="submit">Machine-translate name and eligibility</button></form>
              : <p>Machine translation is off (set TRANSLATE_PROVIDER and its key). You can add translations by hand below.</p>}
            {canEdit && <TranslationForm label="Translate the tournament name" path={path} entityType="tournament" entityId={String(t.id)}
              field="name" sourceLang={String(t.name_lang)} sourceText={String(t.name_original)} />}
            {canEdit && w.eligibility_original && <TranslationForm label="Translate the eligibility" path={path} entityType="registration_window"
              entityId={id} field="eligibility" sourceLang={String(w.eligibility_lang ?? 'en')} sourceText={String(w.eligibility_original)} />}
            {translations.length > 0 && (
              <table className="plain" style={{ marginTop: 8 }}><thead><tr><th>Field</th><th>Lang</th><th>Text</th><th>By</th><th>Status</th></tr></thead>
                <tbody>{translations.map((r, i) => (
                  <tr key={i}><td>{r.field_name}</td><td>{r.target_lang}</td><td lang={r.target_lang}>{r.text}</td><td>{r.provider}</td><td>{r.review_status}</td></tr>))}</tbody></table>
            )}
          </section>

          <section className="panel">
            <h2 style={{ fontSize: 'var(--step-1)' }}>History</h2>
            <ul style={{ paddingLeft: '1.2em' }}>
              {history.map((h, i) => <li key={i}>{iso(h.at).replace('T', ' ').slice(0, 16)}: {h.action} by {h.display_name ?? h.actor_kind}{h.reason ? ` (${h.reason})` : ''}</li>)}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

function TranslationForm(p: { label: string; path: string; entityType: string; entityId: string; field: string; sourceLang: string; sourceText: string }) {
  return (
    <details style={{ marginTop: 8 }}>
      <summary className="btn btn-ghost">{p.label}</summary>
      <form action={saveTranslation} style={{ display: 'grid', gap: 8, marginTop: 8 }}>
        <input type="hidden" name="back" value={p.path} />
        <input type="hidden" name="entity_type" value={p.entityType} />
        <input type="hidden" name="entity_id" value={p.entityId} />
        <input type="hidden" name="field_name" value={p.field} />
        <input type="hidden" name="source_lang" value={p.sourceLang} />
        <input type="hidden" name="source_text" value={p.sourceText} />
        <p style={{ margin: 0 }}><small>Original ({p.sourceLang}): {p.sourceText}</small></p>
        <label className="field">Language
          <select name="target_lang">{LANGS.filter((l) => l.code !== p.sourceLang).map((l) => <option key={l.code} value={l.code}>{l.english}</option>)}</select></label>
        <label className="field">Translation<textarea name="text" required maxLength={600} /></label>
        <button className="btn btn-primary" type="submit">Save translation</button>
      </form>
    </details>
  );
}
