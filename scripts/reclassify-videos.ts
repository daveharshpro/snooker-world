/** Re-sorts stored videos after the category rules change: npx tsx scripts/reclassify-videos.ts */
import { db } from '../src/lib/db';
import { videoCategory, type LiveState } from '../src/lib/media/classify';

const sql = db();
const rows = await sql<{ id: string; title: string; seconds: number | null; live: LiveState | null; grp: string | null; cat: string }[]>`
  SELECT id, title_original AS title, (embed->>'seconds')::int AS seconds, embed->>'live' AS live, embed->>'group' AS grp, embed->>'category' AS cat
    FROM items WHERE type = 'video'`;
let changed = 0;
for (const r of rows) {
  const cat = videoCategory({ title: r.title, seconds: r.seconds, live: r.live ?? 'none', group: r.grp ?? undefined });
  if (cat !== r.cat) { changed++; await sql`UPDATE items SET embed = embed || ${sql.json({ category: cat })} WHERE id = ${r.id}`; }
}
console.log(`${changed} of ${rows.length} videos moved`);
await sql.end();
