import type { Chapter } from '../types';
import { fig, lab, lesson, mistake, ol, p, pro, remember, rule, steps, table, tip, ul } from '../build';

export const aimingAndPotting: Chapter = {
  slug: 'aiming-and-potting',
  track: 'play',
  title: 'Aiming and potting',
  short: 'Contact point, ghost ball, ball fractions, pockets, long pots, throw, plants, sets and doubles.',
  intro: 'Potting is geometry: find the one point on the object ball that sends it to the pocket, then send the cue ball there. This chapter turns that idea into a method you can repeat.',
  level: 'intermediate',
  ball: 'black',
  lessons: [
    lesson('contact-point', 'The contact point', 'The one spot on the object ball you must hit.', [
      p('Draw an imaginary line from the centre of the pocket through the centre of the object ball. Where that line comes out on the far side of the ball is the **contact point**. Hit it with the cue ball and the object ball goes towards the pocket.'),
      fig('contact-point', 'The contact point faces directly away from the pocket. The ghost ball shows where the cue ball must be when it touches it.', true),
      steps(
        ['Stand behind the object ball', 'Look from the pocket through the object ball to find the contact point.'],
        ['Picture the ghost ball', 'Imagine a second ball touching the object ball at the contact point, exactly on the pot line.'],
        ['Aim at the ghost', 'Send the centre of the cue ball to the centre of that ghost ball.'],
      ),
      remember('You aim the cue ball at the **ghost ball’s centre**, not at the contact point. The two are half a ball apart.'),
    ]),

    lesson('ghost-ball-lab', 'Try it: the aim lab', 'Move the cue ball and watch what stays the same.', [
      p('Drag the slider to change the cut angle. The contact point and the ghost ball never move: they only depend on where the pocket is. Only the cue ball’s path changes.'),
      lab('aim'),
      tip('Look at the "what you see" box. From behind the cue ball, a ½-ball pot means the cue ball’s centre lines up with the edge of the object ball.'),
    ]),

    lesson('fractions', 'Ball fractions and angles', 'Full, ¾, ½, ¼ and thin: a language for cut angles.', [
      fig('fractions', 'How much of the object ball the cue ball covers, seen from behind the cue ball, and the cut angle that gives.', true),
      table(['Fraction', 'Cut angle', 'Aim the cue ball’s centre at…'], [
        ['Full ball', '0°', 'The centre of the object ball'],
        ['¾ ball', 'about 14°', 'Halfway between the centre and the edge'],
        ['½ ball', '30°', 'The edge of the object ball'],
        ['¼ ball', 'about 49°', 'Half a ball outside the edge'],
        ['Thin', '70° and more', 'Just grazing the edge'],
      ]),
      ul(
        'The thinner the cut, the less speed the object ball gets. A thin cut needs a firmer hit.',
        'Cuts beyond about 80° are very hard: the margin for error is tiny.',
        'Half-ball pots are the easiest to judge, because you aim at the edge you can see.',
      ),
    ]),

    lesson('pockets', 'How the pockets work', 'Angles and pace decide whether a ball drops.', [
      fig('pockets', 'Corner pockets swallow balls running along the cushion. Middle pockets reject balls that arrive at too sharp an angle.', true),
      ul(
        '**Corner pockets** accept balls from almost any angle, including ones rolling along the cushion.',
        '**Middle pockets** are best approached nearly straight on. The sharper the angle, the smaller the target.',
        'A slow-rolling ball can drop off a jaw; a fast one rattles out. On tight pots, **pace off**.',
        'Pockets on match tables are tighter than on many club tables. Practise on the tightest table you can.',
      ),
      tip('On a shot along the cushion, aim to hit the cushion and the ball together, or the ball first. Hitting the cushion first throws it away from the pocket.'),
    ]),

    lesson('long-pots', 'Long pots', 'The pot that wins frames. Technique beats aim.', [
      fig('long-pot', 'A long-pot practice: blue into the top corner, first straight, then from wider angles.', true),
      ol(
        'Pick the contact point while standing, then commit to it.',
        'Use a slightly longer bridge and a smooth, unhurried backswing.',
        'Stay still and stay down until the ball reaches the pocket.',
        'Pace: medium is enough. Smashing long pots makes the pocket smaller.',
      ),
      mistake('Changing your aim while you’re down on the shot. Doubt makes you steer the cue. If you’re unsure, stand up and start again.'),
      pro('On long pots, the cue ball and object ball both travel a long way, so a small error at your end becomes a big one at the pocket. A straight cue action matters more than perfect aim.'),
    ]),

    lesson('throw-squirt', 'Throw and squirt', 'Why balls don’t always go exactly where geometry says.', [
      p('Two small effects change where the balls go, and good players allow for both.'),
      ul(
        '**Throw**: on slow cut shots, friction between the balls drags the object ball slightly in the direction the cue ball is moving. The pot goes a touch thicker than you aimed. Allow for it by cutting a fraction thinner on slow cuts.',
        '**Squirt (deflection)**: when you use side, the cue ball pushes off slightly the other way. With right side it squirts left; with left side it squirts right.',
        '**Swerve**: on slower or longer shots, and when the cue is raised, side also makes the cue ball curve back the way of the side.',
      ),
      tip('Many players use the **pivot method** for side: line up a centre-ball shot, then pivot the cue from the bridge to the side you want. This allows for part of the squirt automatically. Then practise the shot until you trust it.'),
    ]),

    lesson('plants-doubles', 'Plants, sets, doubles and cannons', 'Pots that use a second ball or a cushion.', [
      p('Sometimes the straight pot isn’t on, but another route is.'),
      fig('plant', 'A plant: the cue ball sends one red into another, which goes into the pocket.'),
      fig('set-shot', 'A set: two touching reds lined up with the pocket. Hit the first one almost anywhere and the second goes in.'),
      fig('double-shot', 'A double: the red comes off the cushion and across into the opposite middle pocket.'),
      fig('cannon', 'A cannon: the cue ball glances off one ball onto another, often to move a ball or reach position.'),
      ul(
        '**Plant**: aim the first ball at the contact point of the second ball, as if the first ball were the cue ball.',
        '**Set**: when two touching balls point at the pocket, the second ball goes in almost whatever you do with the first.',
        '**Double**: use the cushion like a mirror. Doubles into the middle pocket are the most common.',
        '**Cannon**: the cue ball deflects off one ball to hit another. It doesn’t score in snooker, but it’s used to move balls and gain position.',
      ),
      rule('In a plant, the first ball you hit must be a ball on. For a plant on the reds that’s fine; using a colour to plant a red is a foul.'),
    ]),
  ],
  quiz: [
    { q: 'Where is the contact point on the object ball?', options: ['The side facing you', 'Directly opposite the pocket, on the pot line', 'The top of the ball', 'The edge nearest the cushion'], answer: 1, why: 'It’s where the pot line from the pocket through the ball’s centre comes out on the far side.' },
    { q: 'What cut angle is a half-ball pot?', options: ['0°', '14°', '30°', '49°'], answer: 2, why: 'A ½-ball contact cuts the object ball 30°.' },
    { q: 'You use right-hand side. Which way does the cue ball squirt?', options: ['Right', 'Left', 'Straight', 'Up'], answer: 1, why: 'Squirt is always opposite to the side used.' },
    { q: 'On a slow cut shot, throw makes the object ball go…', options: ['Thinner than aimed', 'Thicker than aimed', 'Exactly where aimed', 'Into the air'], answer: 1, why: 'Friction drags it slightly in the cue ball’s direction, so it goes thicker.' },
  ],
};
