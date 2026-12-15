/**
 * The course in the reader's language. Only English is written so far; other languages
 * get the English course (and the page says so) until their own file set exists.
 */
import type { Block, Chapter, Course, Lesson } from './types';
import { en } from './en';

const COURSES: Record<string, Course> = { en };

export function getCourse(lang: string): { course: Course; translated: boolean } {
  const course = COURSES[lang];
  return course ? { course, translated: true } : { course: en, translated: lang === 'en' };
}

export const chapterSlugs = () => en.chapters.map((c) => c.slug);

const plain = (s: string) => s.replace(/\*\*/g, '');
function blockWords(b: Block): string {
  switch (b.type) {
    case 'p': case 'callout': return `${b.type === 'callout' ? b.title ?? '' : ''} ${b.text}`;
    case 'list': return b.items.join(' ');
    case 'steps': return b.items.map((i) => `${i.title} ${i.text}`).join(' ');
    case 'figure': return b.caption;
    case 'table': return [...b.head, ...b.rows.flat(), b.caption ?? ''].join(' ');
    case 'compare': return [...b.good, ...b.bad].join(' ');
    case 'stats': return b.items.map((i) => `${i.value} ${i.label}`).join(' ');
    case 'glossary': return b.terms.map((t) => `${t.term} ${t.def}`).join(' ');
    case 'lab': return '';
  }
}
export const lessonText = (l: Lesson) => plain([l.summary, ...l.blocks.map(blockWords), l.takeaway ?? ''].join(' '));

/** Reading time: 180 words a minute, plus time to watch each figure and try each lab. */
export function lessonMinutes(l: Lesson) {
  const words = lessonText(l).split(/\s+/).filter(Boolean).length;
  const figs = l.blocks.filter((b) => b.type === 'figure').length;
  const labs = l.blocks.filter((b) => b.type === 'lab').length;
  return words / 180 + figs * 0.4 + labs * 2;
}
export const chapterMinutes = (c: Chapter) => Math.max(1, Math.round(c.lessons.reduce((a, l) => a + lessonMinutes(l), 0)));

export function neighbours(course: Course, slug: string) {
  const i = course.chapters.findIndex((c) => c.slug === slug);
  return { prev: i > 0 ? course.chapters[i - 1] : undefined, next: i >= 0 && i < course.chapters.length - 1 ? course.chapters[i + 1] : undefined, index: i };
}

export function courseCounts(course: Course) {
  const blocks = course.chapters.flatMap((c) => c.lessons.flatMap((l) => l.blocks));
  return {
    chapters: course.chapters.length,
    lessons: course.chapters.reduce((a, c) => a + c.lessons.length, 0),
    labs: new Set(blocks.filter((b) => b.type === 'lab').map((b) => (b as { id: string }).id)).size,
    figures: new Set(blocks.filter((b) => b.type === 'figure').map((b) => (b as { id: string }).id)).size,
  };
}
