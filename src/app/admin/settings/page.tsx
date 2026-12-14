import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { saveClosingSoon, addFxRate } from '../actions';
import { Flash } from '../review/shared';

export default async function Settings({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff(['admin']);
  const sp = await searchParams;
  const sql = db();
  const [w] = await sql<{ d: number }[]>`SELECT extract(day FROM closing_soon_window())::int AS d`;
  const fx = await sql`SELECT * FROM fx_rates ORDER BY as_of DESC LIMIT 20`;
  return (
    <>
      <h1 className="page-title">Settings</h1>
      <Flash sp={sp} />
      <div className="grid2">
        <form action={saveClosingSoon} className="panel" style={{ display: 'grid', gap: 8 }}>
          <h2 style={{ fontSize: 'var(--step-1)' }}>“Closing soon”</h2>
          <label className="field">Show “Closing soon” this many days before the deadline<input name="days" type="number" min={1} max={90} defaultValue={w.d} /></label>
          <button className="btn btn-primary" type="submit">Save</button>
        </form>
        <form action={addFxRate} className="panel" style={{ display: 'grid', gap: 8 }}>
          <h2 style={{ fontSize: 'var(--step-1)' }}>Exchange rate to ₹</h2>
          <p style={{ margin: 0 }}>Used to show foreign entry fees in ₹. Enter an official reference rate and name where it came from.</p>
          <label className="field">Currency (e.g. GBP)<input name="base" maxLength={3} required /></label>
          <label className="field">₹ per 1 unit<input name="rate" required inputMode="decimal" /></label>
          <label className="field">Source of the rate (e.g. RBI reference rate)<input name="provider" required /></label>
          <label className="field">Rate date (YYYY-MM-DD)<input name="as_of" required /></label>
          <button className="btn btn-primary" type="submit">Add rate</button>
        </form>
      </div>
      <h2 style={{ marginTop: 'var(--space-8)' }}>Recent rates</h2>
      <table className="plain"><thead><tr><th>Pair</th><th>Rate</th><th>Source</th><th>Date</th></tr></thead>
        <tbody>{fx.map((r) => <tr key={r.id}><td>{r.base}/{r.quote}</td><td>{r.rate}</td><td>{r.provider}</td><td>{r.as_of.toISOString().slice(0, 10)}</td></tr>)}</tbody></table>
    </>
  );
}
