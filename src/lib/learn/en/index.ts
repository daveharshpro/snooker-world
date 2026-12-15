import type { Course } from '../types';
import { tableAndEquipment } from './01-table';
import { howAFrameWorks } from './02-frame';
import { foulsAndPenalties } from './03-fouls';
import { formats } from './04-formats';
import { stanceGripBridge } from './05-stance';
import { cueAction } from './06-cue-action';
import { aimingAndPotting } from './07-aiming';
import { cueBallControl } from './08-cue-ball';
import { breakBuilding } from './09-breaks';
import { safetyAndTactics } from './10-safety';
import { practice } from './11-practice';
import { etiquette } from './12-etiquette';

export const en: Course = {
  lang: 'en',
  ui: {
    title: 'Learn snooker',
    lede: 'Every rule, every format and every technique, from your first stance to building breaks. Explained simply, with moving diagrams and hands-on labs.',
    metaDescription: 'Learn snooker step by step: rules, fouls, formats, stance, cue action, aiming, spin, break-building, safety and practice, with animated diagrams.',
    start: 'Start learning', continue: 'Continue where you left off', review: 'Review from the start', startChapter: 'Start chapter',
    chapter: 'Chapter', lessons: 'lessons', minutes: 'min', quizQs: 'quiz questions',
    levels: { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' },
    yourPath: 'Your path', yourPathLede: 'Five stages, in order. Go from start to finish or jump to what you need.',
    track: 'Stage',
    labsTitle: 'Hands-on labs', labsLede: 'Learn by doing: change the shot and see what happens.',
    labs: {
      aim: { title: 'Aim lab', text: 'Change the cut angle and see the contact point, ghost ball and 90° line.' },
      spin: { title: 'Spin lab', text: 'Choose where the tip hits the cue ball and watch where it goes.' },
      break: { title: 'Break builder', text: 'Pot reds and colours and see the highest break still possible.' },
      snookers: { title: 'Snookers calculator', text: 'Work out points remaining and how many snookers you need.' },
    },
    searchLabel: 'Search the lessons', searchPlaceholder: 'Search: free ball, screw, rest, miss…', searchEmpty: 'Nothing found. Try another word.', glossaryTerm: 'Glossary',
    progress: 'Your progress', progressOf: '{n} of {total} lessons learned', learned: 'Learned', markLearned: 'Mark as learned', markedLearned: 'Learned',
    inThisChapter: 'In this chapter', backToLearn: 'All chapters', prev: 'Previous chapter', next: 'Next chapter', keyTakeaway: 'Key takeaway',
    callout: { rule: 'Rule', tip: 'Tip', mistake: 'Common mistake', pro: 'Pro insight', remember: 'Remember' },
    doTitle: 'Do', dontTitle: 'Don’t',
    pause: 'Pause animation', play: 'Play animation', replay: 'Replay animation',
    quizTitle: 'Check yourself', quizLede: 'Quick quiz', check: 'Check answers', correct: 'Correct.', wrong: 'Not quite.', score: '{n} of {total} correct', retry: 'Try again',
    stats: { chapters: 'Chapters', lessons: 'Lessons', labs: 'Labs', figures: 'Diagrams' },
  },
  tracks: [
    { id: 'know', title: 'Know the game', blurb: 'The table, the rules, the fouls and every format.' },
    { id: 'play', title: 'Build your technique', blurb: 'Stance, grip, bridge, cue action and potting.' },
    { id: 'control', title: 'Control the cue ball', blurb: 'Stun, screw, top, side and where the cue ball goes.' },
    { id: 'win', title: 'Think like a player', blurb: 'Break-building, safety and tactics.' },
    { id: 'practise', title: 'Practise and belong', blurb: 'Drills, targets, etiquette and the language of the game.' },
  ],
  chapters: [
    tableAndEquipment, howAFrameWorks, foulsAndPenalties, formats,
    stanceGripBridge, cueAction, aimingAndPotting,
    cueBallControl,
    breakBuilding, safetyAndTactics,
    practice, etiquette,
  ],
};
