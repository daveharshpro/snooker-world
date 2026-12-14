import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { markSourceChecked, setSourceActive, addOfficialHost, removeOfficialHost } from '../actions';
import { Flash } from '../review/shared';

export default async function AdminSources({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const staff = await requireStaff();
  const sp = await searchParams;
  const sql = db();
  const sources = await sql`SELECT s.*, u.display_name AS checker FROM sources s LEFT JOIN staff_users u ON u.id = s.url_verified_by
    ORDER BY s.is_official DESC, s.hold DESC, (s.url_verified_at IS NULL) DESC, s.name`;
  const orgs = await sql`SELECT o.id, o.name, coalesce(array_agg(h.host ORDER BY h.host) FILTER (WHERE h.host IS NOT NULL), '{}') AS hosts
    FROM organisations o LEFT JOIN official_hosts h ON h.organisation_id = o.id GROUP BY o.id ORDER BY o.name`;
  const isAdmin = staff.role === 'admin';
  return (
    <>
      <h1 className="page-title">Sources</h1>
      <Flash sp={sp} />
      <p className="lede">An official source stays switched off until you open its address yourself and confirm it is genuinely the organisation’s site. The research note is what Claude found on 11 Dec 2026; it is not a verification.</p>
      <table className="plain">
        <thead><tr><th>Source</th><th>Research note</th><th>Manual check</th><th>In use</th></tr></thead>
        <tbody>
          {sources.map((s) => (
            <tr key={s.id}>
              <td><strong>{s.name}</strong><br /><a href={s.homepage_url} target="_blank" rel="noopener noreferrer" className="external">{s.homepage_url}</a>
                <br /><small>{s.kind}{s.is_official ? ' · official' : ''} · {s.region}</small>
                {s.hold && <><br /><span className="chip closing_soon">ON HOLD</span></>}</td>
              <td style={{ maxWidth: 380 }}><small>{s.pre_check ?? '—'}</small></td>
              <td>
                {s.url_verified_at ? <>Checked {s.url_verified_at.toISOString().slice(0, 10)} by {s.checker}</> : isAdmin && s.is_official ? (
                  <form action={markSourceChecked} style={{ display: 'grid', gap: 4 }}>
                    <input type="hidden" name="id" value={s.id} />
                    <label style={{ display: 'flex', gap: 6, minHeight: 44, alignItems: 'center' }}><input type="checkbox" name="confirm" /> I opened this site and it is the organisation’s own</label>
                    {s.hold && <label style={{ display: 'flex', gap: 6, minHeight: 44, alignItems: 'center' }}><input type="checkbox" name="clear_hold" /> Clear the hold</label>}
                    <button className="btn btn-primary" type="submit">I checked this URL</button>
                  </form>
                ) : s.is_official ? 'Not yet' : 'n/a (not official)'}
              </td>
              <td>
                {s.active ? 'Yes' : 'No'}
                {isAdmin && (s.url_verified_at || !s.is_official) && (
                  <form action={setSourceActive}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="active" value={s.active ? 'false' : 'true'} />
                    <button className="linkbtn" type="submit">{s.active ? 'Switch off' : 'Switch on'}</button></form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 style={{ marginTop: 'var(--space-8)' }}>Approved registration hosts</h2>
      <p className="lede">The Register button only appears when the entry link is on one of its organiser’s approved hosts.</p>
      <table className="plain"><thead><tr><th>Organisation</th><th>Hosts</th><th>Add host</th></tr></thead>
        <tbody>{orgs.map((o) => (
          <tr key={o.id}><td>{o.name}</td>
            <td>{o.hosts.length === 0 ? '—' : o.hosts.map((h: string) => (
              <form key={h} action={removeOfficialHost} style={{ display: 'inline-flex', gap: 4, marginRight: 8 }}>
                <code>{h}</code><input type="hidden" name="organisation_id" value={o.id} /><input type="hidden" name="host" value={h} />
                {isAdmin && <button className="linkbtn" type="submit" aria-label={`Remove ${h}`}>remove</button>}</form>))}</td>
            <td>{isAdmin && <form action={addOfficialHost} className="actions"><input type="hidden" name="organisation_id" value={o.id} />
              <label className="sr-only" htmlFor={`h-${o.id}`}>Host for {o.name}</label>
              <input id={`h-${o.id}`} name="host" placeholder="entries.example.org" style={{ minHeight: 44 }} /><button className="btn btn-ghost" type="submit">Add</button></form>}</td></tr>))}
        </tbody></table>
    </>
  );
}
