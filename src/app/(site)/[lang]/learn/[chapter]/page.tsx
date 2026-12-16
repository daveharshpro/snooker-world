import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DEFAULT_LANG, getT, isLang, LANG_CODES } from '@/lib/i18n';
import { chapterMinutes, chapterSlugs, getCourse, lessonMinutes, neighbours } from '@/lib/learn/course';
import { BallBadge, LEVEL_COLOR } from '@/components/learn/BallBadge';
import { Blocks, CalloutIcon, Rich } from '@/components/learn/Blocks';
import { ChapterMeter, LessonTick, MarkLearned, Quiz, TocBox } from '@/components/learn/client';

export function generateStaticParams() {
  return chapterSlugs().map((chapter) => ({ chapter }));
}
export const dynamicParams = false;

type Params = Promise<{ lang: string; chapter: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, chapter } = await params;
  if (!isLang(lang)) return {};
  const c = getCourse(lang).course.chapters.find((x) => x.slug === chapter);
  if (!c) return {};
  const path = `/learn/${c.slug}`;
  return {
    title: c.title, description: c.short,
    alternates: { canonical: `/${lang}${path}`, languages: Object.fromEntries([...LANG_CODES.map((l) => [l, `/${l}${path}`]), ['x-default', `/${DEFAULT_LANG}${path}`]]) },
  };
}

export default async function ChapterPage({ params }: { params: Params }) {
  const { lang, chapter } = await params;
  if (!isLang(lang)) notFound();
  const { course } = getCourse(lang);
  const { ui } = course;
  const c = course.chapters.find((x) => x.slug === chapter);
  if (!c) notFound();
  const { prev, next, index } = neighbours(course, c.slug);
  const n = index + 1;
  const track = course.tracks.find((t) => t.id === c.track);
  const ids = c.lessons.map((l) => l.id);
  const base = `/${lang}/learn`;

  return (
    <div className="ln-chapter" style={{ ['--c' as string]: `var(--ball-${c.ball === 'black' ? 'grey' : c.ball})` }}>
      <div className="ln-readbar" aria-hidden="true" />
      <p className="crumbs">
        <Link href={base}>{getT(lang)('nav.learn')}</Link> <span aria-hidden="true">›</span> <span>{ui.chapter} {n}</span>
      </p>

      <header className="ln-chapter-head">
        <BallBadge c={c.ball} n={n} size={64} />
        <div>
          <p className="eyebrow">{ui.chapter} {n}{track ? ` · ${track.title}` : ''}</p>
          <h1 className="page-title">{c.title}</h1>
          <p className="lede">{c.intro}</p>
          <div className="ln-chapter-meta">
            <span className="chip" style={{ ['--c' as string]: LEVEL_COLOR[c.level] }}>{ui.levels[c.level]}</span>
            <span>{c.lessons.length} {ui.lessons}</span>
            <span>{chapterMinutes(c)} {ui.minutes}</span>
            {c.quiz.length > 0 && <span>{c.quiz.length} {ui.quizQs}</span>}
          </div>
          <ChapterMeter ids={ids} template={ui.progressOf} />
        </div>
      </header>

      <div className="ln-layout">
        <aside className="ln-toc">
          <TocBox summary={ui.inThisChapter}>
            <ol>
              {c.lessons.map((l, i) => (
                <li key={l.id}>
                  <a href={`#${l.id}`}>
                    <span className="ln-toc-n">{n}.{i + 1}</span>
                    <span className="ln-toc-t">{l.title}</span>
                    <LessonTick id={l.id} label={ui.learned} />
                  </a>
                </li>
              ))}
              {c.quiz.length > 0 && (
                <li><a href="#quiz"><span className="ln-toc-n">?</span><span className="ln-toc-t">{ui.quizTitle}</span></a></li>
              )}
            </ol>
          </TocBox>
          <Link className="ln-toc-back" href={base}>← {ui.backToLearn}</Link>
        </aside>

        <div className="ln-lessons">
          {c.lessons.map((l, i) => (
            <section key={l.id} id={l.id} className="ln-lesson panel" aria-labelledby={`${l.id}-h`}>
              <header className="ln-lesson-head">
                <span className="ln-lesson-n">{n}.{i + 1}</span>
                <div>
                  <h2 id={`${l.id}-h`}>{l.title}</h2>
                  <p className="ln-lesson-sum">{l.summary} <span className="ln-lesson-min">· {Math.max(1, Math.round(lessonMinutes(l)))} {ui.minutes}</span></p>
                </div>
              </header>
              <div className="ln-prose">
                <Blocks blocks={l.blocks} ui={ui} />
              </div>
              {l.takeaway && (
                <aside className="ln-takeaway">
                  <CalloutIcon kind="remember" />
                  <div><p className="ln-callout-kind">{ui.keyTakeaway}</p><p><Rich text={l.takeaway} /></p></div>
                </aside>
              )}
              <div className="ln-lesson-foot">
                <MarkLearned id={l.id} label={ui.markLearned} doneLabel={ui.markedLearned} />
                {i < c.lessons.length - 1
                  ? <a className="ln-nextlink" href={`#${c.lessons[i + 1].id}`}>{c.lessons[i + 1].title} ↓</a>
                  : c.quiz.length > 0 && <a className="ln-nextlink" href="#quiz">{ui.quizTitle} ↓</a>}
              </div>
            </section>
          ))}

          {c.quiz.length > 0 && (
            <div id="quiz">
              <Quiz slug={c.slug} questions={c.quiz} labels={{ title: ui.quizTitle, lede: ui.quizLede, check: ui.check, correct: ui.correct, wrong: ui.wrong, score: ui.score, retry: ui.retry }} />
            </div>
          )}

          <nav className="ln-pager" aria-label={ui.inThisChapter}>
            {prev ? (
              <Link className="ln-pager-link is-prev" href={`${base}/${prev.slug}`}>
                <span className="ln-pager-dir">← {ui.prev}</span>
                <span className="ln-pager-t"><BallBadge c={prev.ball} n={index} size={32} />{prev.title}</span>
              </Link>
            ) : <span />}
            {next ? (
              <Link className="ln-pager-link is-next" href={`${base}/${next.slug}`}>
                <span className="ln-pager-dir">{ui.next} →</span>
                <span className="ln-pager-t">{next.title}<BallBadge c={next.ball} n={index + 2} size={32} /></span>
              </Link>
            ) : (
              <Link className="ln-pager-link is-next" href={base}>
                <span className="ln-pager-dir">{ui.backToLearn} →</span>
                <span className="ln-pager-t">{ui.title}</span>
              </Link>
            )}
          </nav>
        </div>
      </div>
    </div>
  );
}
