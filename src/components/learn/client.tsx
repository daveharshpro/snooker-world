'use client';
/**
 * Interactive parts of the Learn pages: saved progress (this device only), figure frames
 * with pause and replay, the "mark as learned" button, chapter quizzes and the search box.
 */
import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';

/* ---------------- progress (localStorage) ---------------- */
const KEY = 'snooker-learn-v1';
const EVT = 'snooker-learn';
interface Progress { done: string[]; quiz: Record<string, number> }
const EMPTY: Progress = { done: [], quiz: {} };

let cacheRaw: string | null = null;
let cache: Progress = EMPTY;
function read(): Progress {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* private mode */ }
  if (raw === cacheRaw) return cache;
  cacheRaw = raw;
  try {
    const p = raw ? JSON.parse(raw) : null;
    cache = { done: Array.isArray(p?.done) ? p.done.filter((x: unknown) => typeof x === 'string') : [], quiz: p?.quiz && typeof p.quiz === 'object' ? p.quiz : {} };
  } catch { cache = EMPTY; }
  return cache;
}
function write(next: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
  window.dispatchEvent(new Event(EVT));
}
function subscribe(cb: () => void) {
  const on = (e: Event) => { if (!(e instanceof StorageEvent) || e.key === KEY) cb(); };
  window.addEventListener('storage', on); window.addEventListener(EVT, on);
  return () => { window.removeEventListener('storage', on); window.removeEventListener(EVT, on); };
}
const useProgress = () => useSyncExternalStore(subscribe, read, () => EMPTY);

function setDone(id: string, on: boolean) {
  const p = read();
  const done = on ? [...new Set([...p.done, id])] : p.done.filter((x) => x !== id);
  write({ ...p, done });
}
function setQuiz(slug: string, score: number) {
  const p = read();
  write({ ...p, quiz: { ...p.quiz, [slug]: Math.max(score, p.quiz[slug] ?? 0) } });
}

/** "Mark as learned" toggle at the end of each lesson. */
export function MarkLearned({ id, label, doneLabel }: { id: string; label: string; doneLabel: string }) {
  const done = useProgress().done.includes(id);
  return (
    <button type="button" className={`btn ${done ? 'btn-ghost ln-learned' : 'btn-primary'}`} aria-pressed={done} onClick={() => setDone(id, !done)}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {done ? doneLabel : label}
    </button>
  );
}

/** A tick beside a lesson in the chapter contents. */
export function LessonTick({ id, label }: { id: string; label: string }) {
  const done = useProgress().done.includes(id);
  return <span className={`ln-tick${done ? ' is-done' : ''}`} role="img" aria-label={done ? label : undefined} aria-hidden={done ? undefined : true} />;
}

/** Progress bar for a chapter: lessons learned out of the total. */
export function ChapterMeter({ ids, template, compact }: { ids: string[]; template: string; compact?: boolean }) {
  const { done } = useProgress();
  const n = ids.filter((i) => done.includes(i)).length;
  const pct = ids.length ? Math.round((n / ids.length) * 100) : 0;
  const text = template.replace('{n}', String(n)).replace('{total}', String(ids.length));
  return (
    <div className={`ln-meter${compact ? ' is-compact' : ''}${n === ids.length && n > 0 ? ' is-full' : ''}`}>
      <div className="ln-meter-bar" role="progressbar" aria-valuemin={0} aria-valuemax={ids.length} aria-valuenow={n} aria-label={text}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <span className="ln-meter-text">{text}</span>
    </div>
  );
}

/** Start or continue the course at the first lesson not yet learned. */
export function ContinueButton({ lessons, startLabel, continueLabel, reviewLabel }: {
  lessons: { href: string; id: string }[]; startLabel: string; continueLabel: string; reviewLabel: string;
}) {
  const { done } = useProgress();
  const next = lessons.find((l) => !done.includes(l.id));
  const started = lessons.some((l) => done.includes(l.id));
  const target = next ?? lessons[0];
  return (
    <Link className="btn btn-primary ln-cta" href={target.href}>
      {next ? (started ? continueLabel : startLabel) : reviewLabel}
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </Link>
  );
}

/** Chapter contents: collapsed on phones so the lesson comes first, open in the desktop sidebar. */
export function TocBox({ summary, children }: { summary: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current && window.matchMedia('(min-width: 1000px)').matches) ref.current.open = true;
  }, []);
  return <details ref={ref} className="ln-toc-box"><summary>{summary}</summary>{children}</details>;
}

/* ---------------- figure frame ---------------- */
/** A figure with its caption; animated figures get pause and replay buttons beside the caption and pause off-screen. */
export function FigureFrame({ children, caption, animated, labels, wide }: {
  children: ReactNode; caption: ReactNode; animated?: boolean; wide?: boolean; labels: { pause: string; play: string; replay: string };
}) {
  const ref = useRef<HTMLElement>(null);
  const [paused, setPaused] = useState(false);
  const [off, setOff] = useState(false);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || !animated || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setOff(!e.isIntersecting), { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, [animated]);
  return (
    <figure ref={ref} className={`ln-fig${wide ? ' is-wide' : ''}${paused || off ? ' is-paused' : ''}`}>
      <div className="ln-fig-art"><div key={run} className="ln-fig-run">{children}</div></div>
      <div className="ln-fig-foot">
        <figcaption>{caption}</figcaption>
        {animated && (
          <div className="ln-fig-ctrl">
            <button type="button" className="ln-icon-btn" onClick={() => setPaused((p) => !p)} aria-pressed={paused} aria-label={paused ? labels.play : labels.pause} title={paused ? labels.play : labels.pause}>
              {paused
                ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
                : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" /></svg>}
            </button>
            <button type="button" className="ln-icon-btn" onClick={() => { setRun((r) => r + 1); setPaused(false); }} aria-label={labels.replay} title={labels.replay}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
        )}
      </div>
    </figure>
  );
}

/* ---------------- quiz ---------------- */
export interface QuizLabels { title: string; lede: string; check: string; correct: string; wrong: string; score: string; retry: string }
export function Quiz({ slug, questions, labels }: { slug: string; questions: { q: string; options: string[]; answer: number; why: string }[]; labels: QuizLabels }) {
  const uid = useId();
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [checked, setChecked] = useState(false);
  const best = useProgress().quiz[slug];
  const score = picked.filter((p, i) => p === questions[i].answer).length;
  const allPicked = picked.every((p) => p !== null);
  const scoreText = labels.score.replace('{n}', String(score)).replace('{total}', String(questions.length));
  return (
    <section className="panel ln-quiz" aria-labelledby={`${uid}-h`}>
      <p className="eyebrow">{labels.title}</p>
      <h2 id={`${uid}-h`}>{labels.lede}</h2>
      {best !== undefined && !checked && <p className="ln-quiz-best">{labels.score.replace('{n}', String(best)).replace('{total}', String(questions.length))} ★</p>}
      <ol className="ln-quiz-list">
        {questions.map((q, qi) => {
          const ok = picked[qi] === q.answer;
          return (
            <li key={qi} className={checked ? (ok ? 'is-right' : 'is-wrong') : undefined}>
              <fieldset disabled={checked}>
                <legend>{q.q}</legend>
                <div className="ln-quiz-opts">
                  {q.options.map((o, oi) => (
                    <label key={oi} className={`ln-opt${checked && oi === q.answer ? ' is-answer' : ''}${checked && picked[qi] === oi && !ok ? ' is-miss' : ''}`}>
                      <input type="radio" name={`${uid}-${qi}`} checked={picked[qi] === oi}
                        onChange={() => setPicked((p) => p.map((v, i) => (i === qi ? oi : v)))} />
                      <span>{o}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {checked && <p className="ln-quiz-why" role="status"><b>{ok ? labels.correct : labels.wrong}</b> {q.why}</p>}
            </li>
          );
        })}
      </ol>
      <div className="actions">
        {!checked
          ? <button type="button" className="btn btn-primary" disabled={!allPicked} onClick={() => { setChecked(true); setQuiz(slug, score); }}>{labels.check}</button>
          : <>
              <p className={`ln-quiz-score${score === questions.length ? ' is-perfect' : ''}`} role="status">{scoreText}</p>
              <button type="button" className="btn btn-ghost" onClick={() => { setPicked(questions.map(() => null)); setChecked(false); }}>{labels.retry}</button>
            </>}
      </div>
    </section>
  );
}

/* ---------------- search ---------------- */
export interface SearchItem { title: string; text: string; where: string; href: string; term?: boolean }
const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/\*\*/g, '');

export function LearnSearch({ items, label, placeholder, empty, termLabel }: { items: SearchItem[]; label: string; placeholder: string; empty: string; termLabel: string }) {
  const [q, setQ] = useState('');
  const uid = useId();
  const index = useMemo(() => items.map((it) => ({ it, title: norm(it.title), hay: norm(`${it.title} ${it.text} ${it.where}`) })), [items]);
  const words = norm(q).split(/\s+/).filter((w) => w.length > 1);
  const hits = words.length
    ? index.filter((x) => words.every((w) => x.hay.includes(w)))
      .sort((a, b) => Number(words.some((w) => b.title.includes(w))) - Number(words.some((w) => a.title.includes(w))))
      .slice(0, 10)
    : [];
  return (
    <div className="ln-search" role="search">
      <label htmlFor={`${uid}-q`} className="sr-only">{label}</label>
      <div className="ln-search-box">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-3.8-3.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        <input id={`${uid}-q`} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} autoComplete="off" aria-controls={`${uid}-r`} />
      </div>
      <div id={`${uid}-r`} aria-live="polite">
        {words.length > 0 && (hits.length === 0
          ? <p className="ln-search-empty">{empty}</p>
          : <ul className="ln-search-results">
              {hits.map(({ it }) => (
                <li key={it.href + it.title}>
                  <Link href={it.href}>
                    <span className="ln-sr-title">{it.title}{it.term && <span className="chip">{termLabel}</span>}</span>
                    <span className="ln-sr-text">{it.text.replace(/\*\*/g, '').slice(0, 150)}</span>
                    <span className="ln-sr-where">{it.where}</span>
                  </Link>
                </li>
              ))}
            </ul>)}
      </div>
    </div>
  );
}
