import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { addSocialPost, hideSocialPost } from '../actions';
import { Flash } from '../review/shared';

export default async function AdminSocial({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const staff = await requireStaff();
  const sp = await searchParams;
  const posts = await db()<{ id: string; platform: string; url: string; title: string; group: string; at: Date; status: string }[]>`
    SELECT i.id, i.platform, i.url, i.title_original AS title, i.embed->>'group' AS group, i.fetched_at AS at, i.status
      FROM items i WHERE i.type = 'social_post' AND (i.embed->>'curated')::boolean ORDER BY i.fetched_at DESC LIMIT 100`;
  const canEdit = staff.role === 'admin' || staff.role === 'editor';
  return (
    <>
      <h1 className="page-title">Social posts</h1>
      <Flash sp={sp} />
      <p className="lede">
        Instagram, X, Facebook and TikTok don’t let other sites read posts automatically without paid or approved access,
        but they do allow a single public post to be embedded. Paste the link of a post by a player, WPBSA, IBSF or anyone
        in snooker, and it appears on the Social page with the platform’s own embed. Bluesky posts and YouTube clips arrive by themselves.
      </p>
      {canEdit && (
        <form action={addSocialPost} className="panel" style={{ display: 'grid', gap: 'var(--space-3)', marginBottom: 'var(--space-8)' }}>
          <label className="field">Link to the post (https://…)
            <input name="url" required maxLength={500} placeholder="https://www.instagram.com/p/… · https://x.com/…/status/… · https://www.facebook.com/…/posts/…" />
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-3)' }}>
            <label className="field">Who posted it
              <select name="group" defaultValue="players">
                <option value="players">A player</option><option value="official">Official body or tour</option><option value="media">Media, club or fans</option>
              </select>
            </label>
            <label className="field">Region
              <select name="region" defaultValue="global"><option value="global">Global</option><option value="india">India</option></select>
            </label>
            <label className="field">Account name (shown on the card)
              <input name="caption" required maxLength={120} placeholder="e.g. Judd Trump" />
            </label>
          </div>
          <label className="field">When it was posted (optional, YYYY-MM-DD)
            <input name="posted" maxLength={10} placeholder="2026-12-12" />
          </label>
          <button className="btn btn-primary" type="submit">Add to the Social page</button>
        </form>
      )}
      <h2>Added posts ({posts.length})</h2>
      {posts.length === 0 ? <p className="empty">None yet.</p> : (
        <table className="plain"><thead><tr><th>Account</th><th>Platform</th><th>Group</th><th>Added</th><th>On the site</th></tr></thead>
          <tbody>{posts.map((p) => (
            <tr key={p.id}>
              <td><a href={p.url} target="_blank" rel="noopener noreferrer" className="external">{p.title}</a></td>
              <td>{p.platform}</td><td>{p.group}</td><td>{p.at.toISOString().slice(0, 10)}</td>
              <td>{p.status === 'visible' ? 'Yes' : 'Hidden'}
                {canEdit && p.status === 'visible' && (
                  <form action={hideSocialPost}><input type="hidden" name="id" value={p.id} /><button className="linkbtn" type="submit">Hide</button></form>
                )}</td>
            </tr>))}
          </tbody></table>
      )}
    </>
  );
}
