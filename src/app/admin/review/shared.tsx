import { LANGS } from '@/lib/i18n';
import { INDIAN_STATES } from '@/lib/format';

export const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : d ? String(d) : '');

export function Field({ label, name, value }: { label: string; name: string; value?: unknown }) {
  return (
    <label className="field">{label}
      <input name={name} defaultValue={value === null || value === undefined ? '' : String(value)} />
    </label>
  );
}

export function Flash({ sp }: { sp: Record<string, string | undefined> }) {
  if (sp.error) return <p className="flash err" role="alert">{sp.error}</p>;
  if (sp.verified) return <p className="flash ok" role="status">Verified. It is now live on the site.</p>;
  if (sp.saved) return <p className="flash ok" role="status">Saved.</p>;
  if (sp.translated) return <p className="flash ok" role="status">{sp.translated} translations added.</p>;
  return null;
}

const LEVELS = ['district', 'state', 'national', 'asian', 'world', 'professional_tour', 'q_school', 'amateur_open', 'other'];
const CATS = ['open', 'junior', 'women', 'seniors', 'para', 'masters'];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function TournamentFields({ t, back, action, canEdit }: { t: any; back: string; action: (fd: FormData) => Promise<void>; canEdit: boolean }) {
  const d = (x: unknown) => (x instanceof Date ? x.toISOString().slice(0, 10) : x ? String(x).slice(0, 10) : '');
  return (
    <form action={action} className="panel" style={{ display: 'grid', gap: 'var(--space-3)' }}>
      <h2 style={{ fontSize: 'var(--step-1)' }}>Tournament</h2>
      <input type="hidden" name="id" value={t.id} /><input type="hidden" name="back" value={back} />
      <Field label="Name (as the organiser writes it)" name="name_original" value={t.name_original} />
      <label className="field">Name language
        <select name="name_lang" defaultValue={t.name_lang}>{LANGS.map((l) => <option key={l.code} value={l.code}>{l.english}</option>)}</select></label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
        <label className="field">Level<select name="level" defaultValue={t.level}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
        <label className="field">Region<select name="region" defaultValue={t.region}><option>india</option><option>global</option></select></label>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend style={{ fontWeight: 600 }}>Categories</legend>
        <div className="actions">{CATS.map((c) => (
          <label key={c} style={{ display: 'flex', gap: 6, alignItems: 'center', minHeight: 44 }}>
            <input type="checkbox" name="categories" value={c} defaultChecked={t.categories?.includes(c)} /> {c}</label>))}</div>
      </fieldset>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
        <Field label="Country (ISO, e.g. IN)" name="country_code" value={t.country_code} />
        <label className="field">State (India)
          <select name="state_code" defaultValue={t.state_code ?? ''}><option value="">—</option>
            {Object.entries(INDIAN_STATES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <Field label="City" name="city" value={t.city} />
        <Field label="Venue" name="venue" value={t.venue} />
        <Field label="Starts (YYYY-MM-DD)" name="starts_on" value={d(t.starts_on)} />
        <Field label="Ends (YYYY-MM-DD)" name="ends_on" value={d(t.ends_on)} />
      </div>
      <Field label="Official tournament page (https://)" name="official_url" value={t.official_url} />
      <label className="field">Review note<textarea name="review_note" defaultValue={t.review_note ?? ''} /></label>
      {canEdit && <button className="btn btn-primary" type="submit">Save tournament</button>}
    </form>
  );
}
