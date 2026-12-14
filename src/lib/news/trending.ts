/**
 * "Trending" = the stories most reported right now. Headlines about the same
 * event are grouped, and each group is ranked by how many publishers covered it,
 * how big the event is, and how fresh it is.
 */

export interface TrendInput { title: string; source: string; category: string; publishedAt: Date | null }
export interface Trend<T> { lead: T; others: T[]; sources: number; score: number }

const HOUR = 3_600_000;
const SAME_EVENT_HOURS = 40;

// Words too common in snooker headlines to show that two of them are about the same thing.
const IGNORE = new Set(`a about after again against ahead all an and are as at back be been before being but by can come could day
did do first for from gets has have he her his how i in into is it its just last more my new next no not now of off on one
or our out over own says set she so than that the their them then there they this three through time to two up was way we
what when who why will with year you top
snooker billiards championship championships tournament event events open world final finals semi quarter round draw
schedule preview results result live watch update information player players match number`.split(/\s+/));

// Different ways headlines say the same thing.
const SAME: Record<string, string> = {
  wins: 'win', won: 'win', winning: 'win', victory: 'win', captures: 'win', claims: 'win', clinch: 'win', clinches: 'win', lifts: 'win', seals: 'win',
  beats: 'beat', defeats: 'beat', edges: 'beat', overcomes: 'beat', crown: 'title', trophy: 'title',
};

function keywords(title: string): Set<string> {
  const words = title.toLowerCase().replace(/['’]s\b/g, '').match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return new Set(words.filter((w) => !/^\d+$/.test(w) && w.length > 1 && !IGNORE.has(w)).map((w) => SAME[w] ?? w));
}

// What happened, not who or where: "X wins title" and "Y wins title" are different stories.
const ACTIONS = new Set(['win', 'beat', 'title', 'third', 'maiden', 'history']);

function sameEvent(a: Set<string>, b: Set<string>): boolean {
  const shared = [...a].filter((w) => b.has(w));
  const names = shared.filter((w) => !ACTIONS.has(w)).length;
  return names >= 2 && shared.length / Math.min(a.size, b.size) >= 0.4;
}

const MAJOR = /\b(world (snooker )?championship|world champion|uk (snooker )?(championship|title|crown|final)|masters (final|title)|crucible|asian games|national (snooker|billiards) championship)\b/i;
const WINNER = /\b(wins?|won|champion|title|crown|captures?|clinch\w*|makes history|maximum|147)\b/i;

export function trending<T extends TrendInput>(items: T[], now = Date.now(), max = 5): Trend<T>[] {
  const time = (i: T) => i.publishedAt?.getTime() ?? 0;
  // Results first, so a group is built around (and headlined by) the outcome rather than a preview.
  const ordered = [...items].sort((a, b) => Number(b.category === 'result') - Number(a.category === 'result') || time(b) - time(a));
  const groups: { words: Set<string>; items: T[] }[] = [];
  for (const item of ordered) {
    const words = keywords(item.title);
    // Compared with the group's first headline only, so groups don't drift from topic to topic.
    const group = groups.find((g) => Math.abs(time(g.items[0]) - time(item)) <= SAME_EVENT_HOURS * HOUR && sameEvent(g.words, words));
    if (group) group.items.push(item);
    else groups.push({ words, items: [item] });
  }

  return groups
    .filter((g) => g.items.length > 1)
    .map(({ items: group }) => {
      const sources = new Set(group.map((i) => i.source)).size;
      const ageDays = Math.max(0, now - Math.max(...group.map(time))) / (24 * HOUR);
      const titles = group.map((i) => i.title).join(' | ');
      const weight = (sources * 3 + Math.min(group.length, 8)) * (MAJOR.test(titles) ? 1.5 : 1) * (WINNER.test(titles) ? 1.3 : 1);
      const [lead, ...others] = group;
      return { lead, others, sources, score: weight * 0.5 ** (ageDays / 3) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
}
