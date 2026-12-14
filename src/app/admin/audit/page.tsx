import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';

export default async function Audit() {
  await requireStaff();
  const rows = await db()`SELECT a.*, u.display_name FROM audit_log a LEFT JOIN staff_users u ON u.id = a.actor_id ORDER BY a.at DESC LIMIT 200`;
  const changed = (b: Record<string, unknown> | null, a: Record<string, unknown> | null) =>
    !b || !a ? '' : Object.keys(a).filter((k) => k !== 'updated_at' && JSON.stringify(a[k]) !== JSON.stringify(b[k])).join(', ');
  return (
    <>
      <h1 className="page-title">Audit log</h1>
      <p className="lede">Every change to registration data, tournaments and approved hosts. This log can’t be edited.</p>
      <table className="plain"><thead><tr><th>When (UTC)</th><th>Who</th><th>What</th><th>Fields changed</th><th>Reason</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}><td>{r.at.toISOString().replace('T', ' ').slice(0, 19)}</td><td>{r.display_name ?? r.actor_kind}</td>
            <td>{r.action} {r.table_name}<br /><small><code>{r.row_id}</code></small></td><td>{changed(r.before, r.after)}</td><td>{r.reason}</td></tr>))}
        </tbody></table>
    </>
  );
}
