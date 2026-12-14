// Fails if any language file is missing a key from en.json, or has extra keys,
// or drops a {placeholder}. Run: node scripts/check-messages.mjs
import { readFileSync, readdirSync } from 'node:fs';
const dir = 'src/messages';
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) =>
  typeof v === 'object' ? flat(v, p + k + '.') : [[p + k, v]]);
const en = Object.fromEntries(flat(JSON.parse(readFileSync(`${dir}/en.json`, 'utf8'))));
let bad = 0;
for (const f of readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'en.json')) {
  const m = Object.fromEntries(flat(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'))));
  const missing = Object.keys(en).filter((k) => !(k in m));
  const extra = Object.keys(m).filter((k) => !(k in en));
  const ph = Object.keys(en).filter((k) => k in m &&
    JSON.stringify((en[k].match(/\{\w+\}/g) ?? []).sort()) !== JSON.stringify((m[k].match(/\{\w+\}/g) ?? []).sort()));
  if (missing.length || extra.length || ph.length) { bad++; console.log(f, { missing, extra, placeholders: ph }); }
  else console.log(f, 'ok', Object.keys(m).length, 'keys');
}
process.exit(bad ? 1 : 0);
