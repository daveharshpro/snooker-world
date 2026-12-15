/**
 * The Learn section: a course of chapters → lessons → content blocks.
 * Content lives in one file set per language (src/lib/learn/<lang>/); a language without
 * its own set is served the English one.
 */

export type BallColor = 'red' | 'yellow' | 'green' | 'brown' | 'blue' | 'pink' | 'black' | 'white';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type LabId = 'aim' | 'spin' | 'break' | 'snookers';

/** Text may use **bold**. */
export type Block =
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'steps'; items: { title: string; text: string }[] }
  | { type: 'callout'; kind: 'rule' | 'tip' | 'mistake' | 'pro' | 'remember'; title?: string; text: string }
  | { type: 'figure'; id: string; caption: string; wide?: boolean }
  | { type: 'lab'; id: LabId }
  | { type: 'table'; head: string[]; rows: string[][]; caption?: string }
  | { type: 'compare'; good: string[]; bad: string[]; goodTitle?: string; badTitle?: string }
  | { type: 'stats'; items: { value: string; label: string }[] }
  | { type: 'glossary'; terms: { term: string; def: string }[] };

export interface Lesson {
  id: string;            // unique across the course, used in URLs (#id) and saved progress
  title: string;
  summary: string;
  blocks: Block[];
  takeaway?: string;
}

export interface QuizQuestion { q: string; options: string[]; answer: number; why: string }

export type TrackId = 'know' | 'play' | 'control' | 'win' | 'practise';

export interface Chapter {
  slug: string;
  track: TrackId;
  title: string;
  short: string;         // one line for cards
  intro: string;
  level: Level;
  ball: BallColor;
  lessons: Lesson[];
  quiz: QuizQuestion[];
}

export interface Track { id: TrackId; title: string; blurb: string }

/** Words on the Learn pages themselves (buttons, labels), kept with the content so a translation is one file set. */
export interface LearnUI {
  title: string; lede: string; metaDescription: string;
  start: string; continue: string; review: string; startChapter: string;
  chapter: string; lessons: string; minutes: string; quizQs: string;
  levels: Record<Level, string>;
  yourPath: string; yourPathLede: string; track: string;
  labsTitle: string; labsLede: string;
  labs: Record<LabId, { title: string; text: string }>;
  searchLabel: string; searchPlaceholder: string; searchEmpty: string; glossaryTerm: string;
  progress: string; progressOf: string; learned: string; markLearned: string; markedLearned: string;
  inThisChapter: string; backToLearn: string; prev: string; next: string; keyTakeaway: string;
  callout: Record<'rule' | 'tip' | 'mistake' | 'pro' | 'remember', string>;
  doTitle: string; dontTitle: string;
  pause: string; play: string; replay: string;
  quizTitle: string; quizLede: string; check: string; correct: string; wrong: string; score: string; retry: string;
  stats: { chapters: string; lessons: string; labs: string; figures: string };
}

export interface Course { lang: string; ui: LearnUI; tracks: Track[]; chapters: Chapter[] }
