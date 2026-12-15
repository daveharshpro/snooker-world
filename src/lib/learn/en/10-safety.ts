import type { Chapter } from '../types';
import { compare, fig, lesson, mistake, ol, p, pro, remember, steps, table, tip, ul } from '../build';

export const safetyAndTactics: Chapter = {
  slug: 'safety-and-tactics',
  track: 'win',
  title: 'Safety and tactics',
  short: 'Safety shots, laying snookers, escaping them, shots to nothing and playing the scoreboard.',
  intro: 'Half of snooker is played when there’s nothing to pot. Safety is the art of leaving your opponent with nothing either, until they make the mistake.',
  level: 'advanced',
  ball: 'green',
  lessons: [
    lesson('why-safety', 'What a safety shot is', 'Hit the ball on, leave nothing, and keep the cue ball out of trouble.', [
      p('A **safety shot** is any shot where you don’t try to pot, but to leave your opponent without an easy pot. A good safety does three things:'),
      ol(
        'It hits the ball on, so it’s not a foul.',
        'It leaves the object ball safe: near a cushion, in the pack, or far from the pockets.',
        'It leaves the cue ball safe: on a cushion, far from the reds, or behind a ball.',
      ),
      remember('The best safety leaves the cue ball **as far from the object balls as possible** and **tight on a cushion**. Long distances and awkward bridges cause misses.'),
    ]),

    lesson('thin-safety', 'The thin safety', 'The most common safety shot in snooker.', [
      fig('thin-safety', 'A thin safety: the cue ball clips the end red and returns to the baulk cushion; the red drifts back towards the pack.', true),
      steps(
        ['Pick the red', 'Choose a red on the edge of the pack.'],
        ['Thin contact', 'Hit it as thinly as you can while being sure of the contact.'],
        ['Pace to baulk', 'Enough pace to bring the cue ball off the top cushion back to the baulk cushion.'],
        ['Check the red', 'The red should stay near the pack or travel to a cushion, not into the open.'],
      ),
      mistake('Hitting the red too thick. It comes out of the pack into the open, and your opponent has an easy pot.'),
    ]),

    lesson('lay-snooker', 'Laying a snooker', 'Hide the cue ball behind a ball that isn’t on.', [
      fig('lay-snooker', 'Laying a snooker: the cue ball stops behind the brown, so your opponent can’t see a red.', true),
      p('A **snooker** forces your opponent to play off one or more cushions or bend the cue ball. Every time they fail to hit the ball on, you collect penalty points, and they may leave you a chance.'),
      ul(
        'The best snookers use a colour close to a cushion, with the cue ball tight behind it.',
        'The further the ball on is from the cue ball, the harder the escape.',
        'Snookers behind the baulk colours are the classic: the reds are a long way off.',
      ),
      tip('When you need snookers, each foul is worth at least 4 (up to 7 when the pink or black is on). Lay the snooker your opponent is most likely to fail to escape, not the one that looks the cleverest.'),
    ]),

    lesson('escaping', 'Escaping a snooker', 'The mirror method, two-cushion escapes and swerves.', [
      fig('escape-mirror', 'Escaping off one cushion: aim at the mirror image of the red on the other side of the cushion.', true),
      steps(
        ['Find the mirror image', 'Picture the ball on reflected through the cushion: the same distance behind the cushion as it is in front.'],
        ['Aim at the image', 'Aim the cue ball at that imaginary ball. With no side and medium pace, it comes off at the same angle.'],
        ['Adjust for pace and side', 'Harder shots come off a little narrower; side changes the angle (running side wider, check side narrower).'],
      ),
      ul(
        '**Two-cushion escapes**: use the corner. A ball off two cushions comes back parallel to its starting path.',
        '**Swerve**: raise the butt slightly and use side to bend the cue ball around the blocking ball. Harder to control but sometimes the only way.',
        '**Hit it firmly enough**: a weak escape that stops short is still a foul, and a possible miss.',
      ),
      pro('When escaping, think about where the cue ball and object ball will end up, not only about hitting the ball. A good escape is also a safety shot.'),
    ]),

    lesson('shot-to-nothing', 'Shots to nothing', 'Pot it and you’re in; miss it and you’re still safe.', [
      p('A **shot to nothing** is a pot you attempt while making sure the cue ball goes safe whatever happens. If you pot, you carry on; if you miss, your opponent is left in trouble.'),
      ul(
        'The classic: a long red into a top pocket, screwing or stunning the cue ball back towards baulk.',
        'Another: a red near a pocket where the cue ball can finish behind a colour.',
        'If the cue ball can’t be made safe, it isn’t a shot to nothing, it’s a gamble.',
      ),
      compare(
        ['Pot: you’re in and the cue ball is near the colours', 'Miss: the cue ball is safe on the baulk cushion'],
        ['Pot: the cue ball is in the open with nothing to play', 'Miss: the red is over a pocket and the cue ball is in the middle of the table'],
        'Shot to nothing', 'Gamble',
      ),
    ]),

    lesson('scoreboard', 'Playing the scoreboard', 'Tactics change with the score.', [
      table(['Situation', 'Typical approach'], [
        ['You’re well ahead', 'Keep it tight. Take low-risk pots and safety shots; make your opponent take the chances.'],
        ['Scores close, many reds left', 'Balanced: take good chances, play safe on poor ones.'],
        ['You’re behind but snookers aren’t needed yet', 'Look for openings; don’t let the frame slip into needing snookers.'],
        ['You need snookers', 'Lay snookers and keep the balls safe; every foul brings you closer.'],
        ['Frame ball / match ball', 'Same routine as always. Play the shot, not the occasion.'],
      ]),
      tip('Before every shot, check points remaining against the score gap. Knowing exactly when your opponent needs snookers tells you how much risk you can take.'),
    ]),

    lesson('mental-game', 'The mental game', 'Pressure, patience and the space between shots.', [
      ul(
        '**Between shots**: sit still, breathe slowly, and don’t replay the last miss.',
        '**At the table**: one shot at a time. Your pre-shot routine is your anchor.',
        '**After a mistake**: accept it, then plan the next safety. Frames are lost by the second mistake more often than the first.',
        '**Patience**: long safety battles reward the player who waits for a good chance.',
      ),
      remember('Pressure is the feeling that the next shot matters. It always does: that’s why a routine you trust is worth more than any single technique.'),
    ]),
  ],
  quiz: [
    { q: 'What makes a good safety shot?', options: ['Potting a ball', 'Hitting the ball on and leaving both balls safe', 'Hitting as hard as possible', 'Missing on purpose'], answer: 1, why: 'Hit the ball on, keep the object ball safe and the cue ball far away or tight to a cushion.' },
    { q: 'How do you aim a one-cushion escape with no side?', options: ['At the ball on', 'At the mirror image of the ball on behind the cushion', 'At the nearest pocket', 'Straight at the cushion'], answer: 1, why: 'Angle in equals angle out, so aim at the reflection.' },
    { q: 'What is a shot to nothing?', options: ['A pot with nothing to lose: the cue ball goes safe if it misses', 'A shot that misses everything', 'A foul', 'The last shot of a frame'], answer: 0, why: 'Pot and you continue; miss and your opponent is still in trouble.' },
  ],
};
