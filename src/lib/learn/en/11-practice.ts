import type { Chapter } from '../types';
import { fig, lesson, ol, p, pro, remember, steps, table, tip, ul } from '../build';

export const practice: Chapter = {
  slug: 'practice-routines',
  track: 'practise',
  title: 'Practice routines',
  short: 'A session plan, the line-up, the black clock, straight cueing, long pots, the colours and tracking progress.',
  intro: 'Playing frames is fun, but structured practice is how you improve. These are the drills coaches and professionals use, with targets for each level.',
  level: 'intermediate',
  ball: 'brown',
  lessons: [
    lesson('session-plan', 'A practice session plan', 'Sixty to ninety minutes with a purpose.', [
      table(['Time', 'Part', 'What to do'], [
        ['10 min', 'Warm-up', 'Straight cueing over the spots; easy pots with centre ball.'],
        ['20 min', 'Potting', 'Long pots or the black clock. Count your successes.'],
        ['20 min', 'Cue ball control', 'Stun, screw and top drills, or position routines.'],
        ['15 min', 'Break-building', 'The line-up or the colours clearance.'],
        ['10 min', 'Safety', 'Thin safeties back to baulk; escapes off one cushion.'],
      ]),
      ul(
        'Practise little and often: four sessions of an hour beat one long session.',
        'Practise the shots you dislike. That’s where the improvement is.',
        'Finish with something you enjoy, like a frame or the line-up.',
      ),
      remember('Write down your scores. If you don’t measure it, you can’t see yourself improve.'),
    ]),

    lesson('line-up', 'The line-up', 'The classic break-building drill.', [
      fig('line-up', 'The line-up: the reds in a line up the middle of the table, with the colours on their spots.', true),
      steps(
        ['Set up', 'Place the 15 reds in a line along the middle of the table, between the colour spots, with the colours on their spots.'],
        ['Play', 'Pot a red, then any colour, as in a normal frame. Colours are re-spotted.'],
        ['Clear', 'After the last red, clear the colours in order.'],
        ['Score', 'Count your break. Any miss ends the attempt.'],
      ),
      tip('Start with fewer reds (5 or 10). Try to keep the cue ball in the middle of the table, and avoid nudging other reds onto cushions.'),
    ]),

    lesson('black-clock', 'The black-ball clock', 'Potting from every angle around the black.', [
      fig('black-clock', 'Pot the black from each numbered position around its spot, working round like a clock.', true),
      ol(
        'Put the black on its spot.',
        'Place the cue ball on position 1, about 30 cm from the black.',
        'Pot the black into a top corner, re-spot it, and move to the next position.',
        'Any miss and you start again from position 1.',
      ),
      tip('Make it harder: move the cue ball further away, or demand that the cue ball finish on a particular side after each pot.'),
    ]),

    lesson('drill-straight', 'Straight cueing and stun drills', 'The daily check on your cue action.', [
      fig('straight-cueing', 'Up and down over the spots: if the cue ball comes back to your tip, your cue went straight.', true),
      ul(
        '**Spot to spot**: from the brown spot, over the blue, pink and black spots, and back.',
        '**Stun drill**: blue on its spot, cue ball straight behind it; pot the blue into a middle pocket and stop the cue ball dead. Move the cue ball further away each time.',
        '**Screw-back drill**: the same set-up, but screw the cue ball back into a target zone.',
      ),
      pro('Many professionals start every session the same way, with straight cueing. It’s a check, not a warm-up: if the cue ball doesn’t come back straight, fix that first.'),
    ]),

    lesson('drill-long', 'Long pots', 'Build confidence from distance.', [
      fig('long-pot', 'The blue into a top corner, first straight, then from wider angles.', true),
      steps(
        ['Straight first', 'Cue ball in the D, blue on its spot, straight into a top corner.'],
        ['Add angle', 'Move the cue ball along the baulk line for thinner cuts.'],
        ['Score', 'Ten attempts from each position; write down how many went in.'],
      ),
    ]),

    lesson('drill-colours', 'The colours clearance', 'One pattern, practised until it’s automatic.', [
      fig('colours-clearance', 'Yellow, green, brown, blue, pink, black, all from their spots.', true),
      p('Place the colours on their spots and the cue ball in the D. Clear them in order. Start with ball in hand for the yellow; the challenge is getting from each colour to the next.'),
      tip('Once you can clear the colours, start with the cue ball somewhere awkward: on a cushion or behind a colour.'),
    ]),

    lesson('tracking', 'Targets and tracking', 'How to tell you’re improving.', [
      table(['Drill', 'Beginner', 'Club player', 'Strong amateur'], [
        ['Black clock (6 positions)', '2', '4', 'All 6 without a miss'],
        ['Line-up (15 reds)', '20', '50', 'Century'],
        ['Colours clearance', 'Yellow to brown', 'Total clearance', 'Clearance 7 times out of 10'],
        ['Long pots (10 tries)', '2–3', '5–6', '8+'],
      ]),
      ul(
        'Keep a simple log: date, drill, score, and one note about technique.',
        'Re-test every two weeks. Improvement comes in steps, not a straight line.',
        'Film yourself once a month from the side and from behind to check your action.',
      ),
      remember('These targets are rough guides, not exams. Beating your own last score is what counts.'),
    ]),
  ],
  quiz: [
    { q: 'What should come first in a practice session?', options: ['Power shots', 'Straight cueing as a warm-up and check', 'A full frame', 'Massé shots'], answer: 1, why: 'Straight cueing checks your action before anything else.' },
    { q: 'In the line-up, what happens to the colours you pot while reds remain?', options: ['They stay off', 'They are re-spotted', 'They go in the D', 'You choose'], answer: 1, why: 'Same as a frame: re-spotted until the reds are gone.' },
    { q: 'Why write down your drill scores?', options: ['It’s a rule', 'To see your improvement and spot weaknesses', 'For the referee', 'It isn’t useful'], answer: 1, why: 'Measuring shows progress and where to focus.' },
  ],
};
