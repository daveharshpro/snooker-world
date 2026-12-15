import type { Chapter } from '../types';
import { compare, fig, lab, lesson, mistake, ol, p, pro, remember, steps, table, tip, ul } from '../build';

export const breakBuilding: Chapter = {
  slug: 'break-building',
  track: 'win',
  title: 'Break-building',
  short: 'Position play, the right side of the ball, using the black, opening the pack and clearing up.',
  intro: 'A break is a chain of shots, each one setting up the next. Building breaks is less about spectacular pots and more about simple, repeatable positions.',
  level: 'intermediate',
  ball: 'yellow',
  lessons: [
    lesson('position-basics', 'Thinking three shots ahead', 'Every shot does two jobs: pot this ball, set up the next.', [
      p('Before every shot, know three things: the ball you’re potting, the ball you’re going to next, and the one after that. The cue ball should finish where the next pot is easy **and** leads on to the one after.'),
      steps(
        ['Pot', 'Which ball and which pocket?'],
        ['Position', 'Where must the cue ball stop to pot the next ball comfortably?'],
        ['Plan', 'From there, what comes next? If the plan breaks down, what’s the safe option?'],
      ),
      table(['Ideal position', 'Why'], [
        ['30–60 cm from the object ball', 'Close enough to pot easily, far enough to control the cue ball'],
        ['A slight angle, not dead straight', 'An angle lets you send the cue ball where you want; dead straight only lets you stop, follow or screw back'],
        ['Away from cushions', 'A full bridge and a free cue arm'],
      ]),
      remember('Position is a **zone**, not a spot. Aim for an area where several next shots are possible, not one perfect point.'),
    ]),

    lesson('right-side', 'The right side of the ball', 'Leave an angle that sends the cue ball where you need it.', [
      fig('right-side-of-ball', 'Three places to leave the cue ball for the black. From the right side, the cue ball comes naturally back towards the next red.', true),
      p('For each pot there is a **right side** and a **wrong side**. On the right side, the angle naturally sends the cue ball towards your next ball. On the wrong side, you would have to fight the angle with heavy spin, or go round the table.'),
      ul(
        'Look at where the next ball is before you choose the angle.',
        'If you have to come back towards the pack, leave an angle that sends the cue ball that way.',
        'Dead straight is safe for potting but limits where the cue ball can go.',
      ),
      mistake('Playing for a dead-straight position every time. It feels safe, but then you can only stop, screw back or follow, and the break stalls.'),
    ]),

    lesson('black-ball', 'Building around the black', 'Why the top of the table is where big breaks live.', [
      p('In most breaks, the reds sit near the pink and black. That makes the **black** the key colour: you can pot a red, pot the black, and stay in the same area.'),
      ul(
        'Red, black, red, black: each black is worth 7 and keeps the cue ball near the reds.',
        'When the black is blocked, use the **pink**, then the **blue**. The blue can be potted into all four corners from the middle of the table.',
        'The baulk colours (yellow, green, brown) are a long way from the reds. Use them when you have to, then come back up the table.',
      ),
      pro('Count colours as you go. If every red is with the black, you’re on a maximum: 8 points per red, 120 with the 15 reds, then 27 for the colours.'),
      lab('break'),
    ]),

    lesson('open-pack', 'Opening the pack', 'Spreading the reds so the break can continue.', [
      fig('split-pack', 'The black goes in and the cue ball comes off the top cushion into the reds, spreading them.', true),
      ol(
        'Open the pack **early**, while you still have loose reds to fall back on.',
        'The best time is off a pot on the black or pink, using the cue ball to cannon into the reds.',
        'Hit the pack at a medium-firm pace: enough to spread the reds, not so hard the cue ball flies off somewhere awkward.',
        'Aim for the side of the pack, not the middle, so the cue ball comes out again.',
      ),
      mistake('Waiting until the last loose red to open the pack. If the split goes wrong, there’s nothing left to pot.'),
    ]),

    lesson('problem-balls', 'Problem balls and key balls', 'Deal with trouble early, and save an easy red for last.', [
      ul(
        '**Problem balls**: reds on cushions, in clusters or near the baulk. Deal with them while you still have easy reds to come back to.',
        '**Key ball**: the last red should be one that lets you get on a good colour, then on the yellow.',
        '**The final red and colour**: plan to finish on the right side of the yellow, so the clearance flows.',
      ),
      tip('When you take a red, ask: “If this were the last red, would I be in trouble?” If yes, deal with the difficult ones first.'),
    ]),

    lesson('clearing-colours', 'Clearing the colours', 'The six colours as a single, flowing pattern.', [
      table(['Shot', 'Typical position plan'], [
        ['Yellow → green', 'Leave a slight angle on the yellow so the cue ball can come off the side cushion towards the green.'],
        ['Green → brown', 'Natural angle back across the baulk area.'],
        ['Brown → blue', 'From the brown, come off the side cushion up to the blue.'],
        ['Blue → pink', 'Leave a thin angle on the blue; stun or roll onto the pink.'],
        ['Pink → black', 'Keep the cue ball near the middle of the table to land on the black.'],
      ]),
      p('The colours stay on their spots, so the clearance is a pattern you can practise until it’s automatic. See the practice chapter for the colours drill.'),
    ]),

    lesson('shot-selection', 'Shot selection', 'When to go for it and when to stop.', [
      compare(
        ['Pots you make 7 times out of 10 or more', 'Simple position, even if it scores fewer points', 'Playing safe when the next pot is low-percentage'],
        ['The “miracle” pot that leaves the table open if it misses', 'Heavy spin where plain ball would do', 'Going for the black when the blue is easier and keeps the break going'],
        'Good choices', 'Risky choices',
      ),
      remember('The best break-builders don’t pot harder balls; they leave themselves easier ones.'),
    ]),
  ],
  quiz: [
    { q: 'Why is a slight angle often better than a dead-straight position?', options: ['It’s easier to pot', 'It lets you send the cue ball where you want', 'The rules require it', 'It scores more'], answer: 1, why: 'An angle gives you a natural path for the cue ball to the next ball.' },
    { q: 'When is the best time to open the pack?', options: ['On the last loose red', 'Early, while loose reds remain', 'Never', 'Only in the colours stage'], answer: 1, why: 'Early, so you still have reds to pot if the split goes wrong.' },
    { q: 'Which colour is usually the key to big breaks?', options: ['Yellow', 'Brown', 'Black', 'Green'], answer: 2, why: 'The black sits near the reds and is worth 7.' },
  ],
};
