import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DEFAULT_LANG, getT, isLang, LANG_CODES } from '@/lib/i18n';
import { chapterMinutes, courseCounts, getCourse } from '@/lib/learn/course';
import type { LabId } from '@/lib/learn/types';
import { BallBadge, LEVEL_COLOR } from '@/components/learn/BallBadge';
import { ChapterMeter, ContinueButton, LearnSearch, type SearchItem } from '@/components/learn/client';
import { BreakOff } from '@/components/learn/figures/scenes';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { ui } = getCourse(lang).course;
  return {
    title: ui.title, description: ui.metaDescription,
    alternates: { canonical: `/${lang}/learn`, languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}/learn`]), ['x-default', `/${DEFAULT_LANG}/learn`]]) },
  };
}

const LAB_ICON: Record<LabId, string> = {
  aim: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0',
  spin: 'M12 4a8 8 0 1 0 8 8M20 4v4h-4M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  break: 'M4 19V9M10 19V5M16 19v-7M22 19H2',
  snookers: 'M5 4h14v16H5zM8 8h8M8 12h2M12 12h2M16 12h0M8 16h2M12 16h2',
};

export default async function LearnHome({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const { course } = getCourse(lang);
  const { ui } = course;
  const counts = courseCounts(course);
  const href = (slug: string, hash = '') => `/${lang}/learn/${slug}${hash ? `#${hash}` : ''}`;
  const allLessons = course.chapters.flatMap((c) => c.lessons.map((l) => ({ id: l.id, href: href(c.slug, l.id) })));
  const num = (slug: string) => course.chapters.findIndex((c) => c.slug === slug) + 1;

  const search: SearchItem[] = course.chapters.flatMap((c) => [
    ...c.lessons.map((l) => ({ title: l.title, text: l.summary, where: `${ui.chapter} ${num(c.slug)} · ${c.title}`, href: href(c.slug, l.id) })),
    ...c.lessons.flatMap((l) => l.blocks.flatMap((b) => (b.type === 'glossary'
      ? b.terms.map((t) => ({ title: t.term, text: t.def, where: c.title, href: href(c.slug, `term-${t.term.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`), term: true }))
      : []))),
  ]);

  const labs = course.chapters.flatMap((c) => c.lessons.flatMap((l) => l.blocks
    .filter((b): b is { type: 'lab'; id: LabId } => b.type === 'lab')
    .map((b) => ({ id: b.id, href: href(c.slug, l.id) }))));
  const uniqueLabs = labs.filter((x, i) => labs.findIndex((y) => y.id === x.id) === i);

  return (
    <>
      <section className="ln-hero panel">
        <div className="ln-hero-text">
          <p className="eyebrow">{getT(lang)('nav.learn')}</p>
          <h1 className="page-title">{ui.title}</h1>
          <p className="lede">{ui.lede}</p>
          <div className="actions">
            <ContinueButton lessons={allLessons} startLabel={ui.start} continueLabel={ui.continue} reviewLabel={ui.review} />
            <a className="btn btn-ghost" href="#path">{ui.yourPath}</a>
          </div>
          <ChapterMeter ids={allLessons.map((l) => l.id)} template={ui.progressOf} />
        </div>
        <div className="ln-hero-art" aria-hidden="true"><BreakOff /></div>
        <dl className="ln-hero-stats">
          <div><dt>{ui.stats.chapters}</dt><dd className="tabular">{counts.chapters}</dd></div>
          <div><dt>{ui.stats.lessons}</dt><dd className="tabular">{counts.lessons}</dd></div>
          <div><dt>{ui.stats.figures}</dt><dd className="tabular">{counts.figures}</dd></div>
          <div><dt>{ui.stats.labs}</dt><dd className="tabular">{counts.labs}</dd></div>
        </dl>
      </section>

      <LearnSearch items={search} label={ui.searchLabel} placeholder={ui.searchPlaceholder} empty={ui.searchEmpty} termLabel={ui.glossaryTerm} />

      <section id="path" className="ln-path" aria-labelledby="ln-path-h">
        <h2 id="ln-path-h" className="ln-section-title">{ui.yourPath}</h2>
        <p className="ln-section-lede">{ui.yourPathLede}</p>
        <ol className="ln-tracks">
          {course.tracks.map((tr, ti) => {
            const chapters = course.chapters.filter((c) => c.track === tr.id);
            return (
              <li key={tr.id} className="ln-track" style={{ ['--i' as string]: ti }}>
                <div className="ln-track-head">
                  <span className="ln-track-n" aria-hidden="true">{ti + 1}</span>
                  <div>
                    <p className="ln-track-eyebrow">{ui.track} {ti + 1}</p>
                    <h3>{tr.title}</h3>
                    <p>{tr.blurb}</p>
                  </div>
                </div>
                <ul className="ln-cards">
                  {chapters.map((c) => (
                    <li key={c.slug}>
                      <Link className="ln-card" href={href(c.slug)} style={{ ['--c' as string]: `var(--ball-${c.ball === 'black' ? 'grey' : c.ball})` }}>
                        <BallBadge c={c.ball} n={num(c.slug)} />
                        <span className="ln-card-body">
                          <span className="ln-card-title">{c.title}</span>
                          <span className="ln-card-short">{c.short}</span>
                          <span className="ln-card-meta">
                            <span className="chip" style={{ ['--c' as string]: LEVEL_COLOR[c.level] }}>{ui.levels[c.level]}</span>
                            <span>{c.lessons.length} {ui.lessons} · {chapterMinutes(c)} {ui.minutes}</span>
                          </span>
                          <ChapterMeter compact ids={c.lessons.map((l) => l.id)} template={ui.progressOf} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="ln-labs" aria-labelledby="ln-labs-h">
        <h2 id="ln-labs-h" className="ln-section-title">{ui.labsTitle}</h2>
        <p className="ln-section-lede">{ui.labsLede}</p>
        <ul className="ln-lab-cards">
          {uniqueLabs.map((l) => (
            <li key={l.id}>
              <Link className="ln-lab-card" href={l.href}>
                <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={LAB_ICON[l.id]} /></svg>
                <b>{ui.labs[l.id].title}</b>
                <span>{ui.labs[l.id].text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
