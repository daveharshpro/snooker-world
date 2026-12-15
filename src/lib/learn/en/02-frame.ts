import type { Chapter } from '../types';
import { fig, lab, lesson, mistake, ol, p, pro, remember, rule, stats, steps, table, tip, ul } from '../build';

export const howAFrameWorks: Chapter = {
  slug: 'how-a-frame-works',
  track: 'know',
  title: 'How a frame works',
  short: 'Break-off, reds and colours, re-spotting, the colours stage and how a frame ends.',
  intro: 'A frame of snooker follows a simple rhythm: red, colour, red, colour, then the colours in order. Learn that rhythm and you can follow any match.',
  level: 'beginner',
  ball: 'red',
  lessons: [
    lesson('frame-goal', 'The aim of the game', 'Score more points than your opponent in each frame.', [
      p('A **frame** is one game, from the break-off until the balls are cleared or someone concedes. You score by potting balls and from your opponent’s fouls. Whoever has more points at the end wins the frame.'),
      p('A **match** is a number of frames: "best of 7" means the first to win 4. A World Championship final is best of 35, so the winner needs 18 frames.'),
      stats(['147', 'Maximum break'], ['15', 'Reds'], ['8', 'Red + black'], ['27', 'All six colours']),
      remember('Two ways to score: **pot the right balls**, or **make your opponent foul**. Good players do both.'),
    ]),

    lesson('break-off', 'The break-off', 'How every frame starts.', [
      ol(
        'Toss a coin to decide who breaks off in the first frame. After that, players take it in turns to break off.',
        'The cue ball is **in hand**: place it anywhere in the D, or on its lines.',
        'Your first shot must hit a **red** first. Hitting a colour first is a foul.',
        'If a red goes in, you carry on. If not, your opponent comes to the table.',
      ),
      fig('break-off', 'The standard break-off: hit the end red thinly with a little side, then bring the cue ball off the top and side cushions back to baulk.', true),
      tip('Most players break from between the brown and yellow spots, clipping the outside red on the back row. The aim is not to pot, but to leave the cue ball tight on the baulk cushion with as few reds loose as possible.'),
      mistake('Hitting the pack too full. Reds scatter, the cue ball stays in the middle, and your opponent gets an easy start.'),
    ]),

    lesson('reds-and-colours', 'Red, colour, red, colour', 'How a turn at the table works while reds remain.', [
      p('While any reds are on the table, your turn always starts on a **red**. Pot it and you must then play a **colour**. Pot the colour and it comes back on its spot, and you go for a red again.'),
      fig('red-then-colour', 'Pot a red (1), then a colour (here the black, 7). The black is put back on its spot and you go back to the reds.', true),
      steps(
        ['On a red', 'Hit a red first. Every red that goes in on the same shot scores 1 point.'],
        ['On a colour', 'Choose any one colour. Say which one if it isn’t obvious (this is "nominating"); the referee may ask you.'],
        ['Colour potted', 'Score its value. The referee puts it back on its own spot.'],
        ['Back to a red', 'Keep going, red then colour, until you miss or foul.'],
      ),
      rule('Potting a colour when you are on a red, or two colours in one shot, is a **foul**. So is hitting a different colour first from the one you nominated.'),
      lab('break'),
    ]),

    lesson('respotting', 'Re-spotting the colours', 'Where a colour goes when its own spot is covered.', [
      p('Colours potted while reds remain (and the colour potted straight after the last red) always come back. The referee puts the ball on its own spot. But what if another ball is sitting there?'),
      fig('respot', 'The black’s spot is blocked by a red, so the black goes on the highest-value free spot: the pink spot.'),
      ol(
        'If its own spot is free, the ball goes there.',
        'If not, it goes on the **highest-value spot** that is free (black first, then pink, blue and so on).',
        'If every spot is covered, it goes as close as possible to its own spot, on a straight line towards the top cushion.',
        'For the pink and black, if even that is impossible, it goes as close as possible below its spot, towards baulk.',
      ),
      rule('A re-spotted ball must not touch any other ball. Playing before the referee has finished re-spotting is a foul.'),
    ]),

    lesson('colours-stage', 'The colours stage', 'Clearing the colours in order after the last red.', [
      p('After the last red, you get one more colour of your choice as normal (and it comes back). Then the colours must be potted **in order of value**, and this time they stay down.'),
      fig('colours-clearance', 'Yellow, green, brown, blue, pink, black: the colours go in order of value, and stay down.', true),
      table(['Order', 'Ball', 'Points', 'Points left after it'], [
        ['1', 'Yellow', '2', '25'], ['2', 'Green', '3', '22'], ['3', 'Brown', '4', '18'], ['4', 'Blue', '5', '13'], ['5', 'Pink', '6', '7'], ['6', 'Black', '7', '0'],
      ]),
      pro('A "total clearance" means potting every ball that is left in one visit. A **century** is a break of 100 or more.'),
    ]),

    lesson('turns-breaks', 'Turns, breaks and the score', 'What counts as a break and how the referee keeps score.', [
      p('A **visit** (or turn) is your time at the table, from your first shot until you miss, foul or the frame ends. A **break** is the total you score with pots in one visit.'),
      ul(
        'A miss ends your visit, without a penalty, as long as you hit the right ball first and nothing else went wrong.',
        'Points from your opponent’s fouls go on your score, but they are not part of a break.',
        'The referee calls out the break as it grows. In matches, the scoreboard also shows **points remaining**: how many are still left on the table.',
      ),
      table(['Break', 'What it’s called'], [['50+', 'Half-century'], ['100+', 'Century'], ['147', 'Maximum (a "147")']]),
      tip('Practise working out points remaining in your head: each red left is worth 8 (red + black), plus 27 for the colours. It decides whether you need snookers.'),
    ]),

    lesson('frame-end', 'How a frame ends', 'The final black, the re-spotted black and conceding.', [
      ul(
        'Normally the frame ends when the **black** is potted (or fouled) as the last ball.',
        'A player may **concede** (give up) the frame, usually at their own turn. Conceding once you can no longer win is good sportsmanship.',
        'In matches with a three-miss rule, the referee can award the frame to the opponent (see the fouls chapter).',
      ),
      rule('If the scores are **level** after the last black, the black is put back on its spot: a **re-spotted black**. The players toss a coin, the winner chooses who plays first, and that player starts with the cue ball in hand. The next score or foul wins the frame.', 'Re-spotted black'),
      stats(['Best of 7', 'First to 4'], ['Best of 19', 'First to 10'], ['Best of 35', 'First to 18']),
    ]),
  ],
  quiz: [
    { q: 'You pot a red. What must you play next?', options: ['Another red', 'Any colour', 'The yellow', 'The lowest colour on the table'], answer: 1, why: 'After a red, you play any one colour, then back to a red.' },
    { q: 'You pot two reds in one shot. How many points?', options: ['1', '2', 'It’s a foul', '0'], answer: 1, why: 'Every red that goes in on a legal shot scores 1.' },
    { q: 'The black’s spot is covered. Where does the black go?', options: ['On the pink spot, if it is free', 'Next to its spot, anywhere', 'In the D', 'It stays off the table'], answer: 0, why: 'It goes on the highest-value free spot. With the black spot covered, that’s the pink spot.' },
    { q: 'Scores are level after the final black. What happens?', options: ['The frame is a draw', 'The black is re-spotted and played for', 'The player who broke off wins', 'All the colours are re-spotted'], answer: 1, why: 'A re-spotted black decides it. The next score or foul wins.' },
    { q: 'In the colours stage, which ball do you play after the brown?', options: ['Green', 'Pink', 'Blue', 'Any colour'], answer: 2, why: 'Yellow, green, brown, blue, pink, black.' },
  ],
};
