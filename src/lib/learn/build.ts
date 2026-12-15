/** Small constructors that keep the course files readable. */
import type { Block, LabId, Lesson } from './types';

export const p = (text: string): Block => ({ type: 'p', text });
export const ul = (...items: string[]): Block => ({ type: 'list', items });
export const ol = (...items: string[]): Block => ({ type: 'list', items, ordered: true });
export const steps = (...items: [string, string][]): Block => ({ type: 'steps', items: items.map(([title, text]) => ({ title, text })) });
export const rule = (text: string, title?: string): Block => ({ type: 'callout', kind: 'rule', text, title });
export const tip = (text: string, title?: string): Block => ({ type: 'callout', kind: 'tip', text, title });
export const mistake = (text: string, title?: string): Block => ({ type: 'callout', kind: 'mistake', text, title });
export const pro = (text: string, title?: string): Block => ({ type: 'callout', kind: 'pro', text, title });
export const remember = (text: string, title?: string): Block => ({ type: 'callout', kind: 'remember', text, title });
export const fig = (id: string, caption: string, wide = false): Block => ({ type: 'figure', id, caption, wide });
export const lab = (id: LabId): Block => ({ type: 'lab', id });
export const table = (head: string[], rows: string[][], caption?: string): Block => ({ type: 'table', head, rows, caption });
export const compare = (good: string[], bad: string[], goodTitle?: string, badTitle?: string): Block => ({ type: 'compare', good, bad, goodTitle, badTitle });
export const stats = (...items: [string, string][]): Block => ({ type: 'stats', items: items.map(([value, label]) => ({ value, label })) });
export const glossary = (...terms: [string, string][]): Block => ({ type: 'glossary', terms: terms.map(([term, def]) => ({ term, def })) });
export const lesson = (id: string, title: string, summary: string, blocks: Block[], takeaway?: string): Lesson => ({ id, title, summary, blocks, takeaway });
