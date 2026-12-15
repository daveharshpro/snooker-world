import type { Chapter } from '../types';
import { compare, fig, lab, lesson, mistake, p, pro, remember, rule, steps, table, tip, ul } from '../build';

export const cueBallControl: Chapter = {
  slug: 'cue-ball-control',
  track: 'control',
  title: 'Cue ball control and spin',
  short: 'Where to hit the cue ball: centre, stun, screw, top, side, the 90° rule, squirt, swerve and more.',
  intro: 'Potting wins you one shot. Controlling the cue ball wins you the next one. Where your tip hits the cue ball, and how hard, decides where it ends up.',
  level: 'intermediate',
  ball: 'red',
  lessons: [
    lesson('cue-ball-map', 'The cue ball map', 'Every spin starts with where the tip strikes.', [
      fig('cue-ball-map', 'Where the tip strikes the cue ball, and what each spot does.', true),
      table(['Strike', 'Name', 'After hitting the object ball the cue ball…'], [
        ['Above centre', 'Top (follow)', 'rolls forward, following the object ball'],
        ['Centre', 'Plain ball', 'rolls on gently once it has picked up natural roll'],
        ['Just below centre', 'Stun', 'stops dead on a straight pot, or leaves at 90° on a cut'],
        ['Well below centre', 'Screw (draw)', 'spins back towards you'],
        ['Left or right of centre', 'Side', 'changes its angle off cushions'],
      ]),
      rule('Don’t strike further than about half the ball’s radius from the centre. Beyond that the tip slides off: a **miscue**. A miscue isn’t a foul on its own, but the cue ball goes anywhere.', 'The miscue limit'),
      tip('Chalk before every spin shot. A miscue on a screw shot is almost always a chalk or a cue-action problem.'),
    ]),

    lesson('natural-roll', 'Centre ball and natural roll', 'How a ball slides, then rolls.', [
      p('A cue ball hit in the centre first **slides** across the cloth, then friction makes it **roll**. Once it rolls naturally, it behaves as if it had a little top: after a straight pot it follows forward.'),
      ul(
        'Short distance or hard hit: the cue ball is still sliding at contact, so it stops more.',
        'Long distance or slow hit: it’s rolling at contact, so it follows through.',
        'Knowing when the slide turns into roll is half of positional play.',
      ),
      remember('The further the cue ball travels before contact, the more it rolls. To stop it over a long distance you need to hit lower.'),
    ]),

    lesson('stun', 'Stun', 'Stop the cue ball dead, or send it off at 90°.', [
      p('With **stun**, the cue ball arrives at the object ball sliding with no spin. On a straight pot it stops dead on the spot; on a cut it leaves along the **tangent line**, at 90° to the object ball’s path.'),
      fig('stun-screw-top', 'Three straight pots: stun stops the cue ball, screw brings it back, top makes it follow.', true),
      steps(
        ['Aim low', 'Strike just below centre. Further away or slower pace needs lower.'],
        ['Level cue', 'Keep the cue as level as possible.'],
        ['Punch through', 'A crisp stroke with a short follow-through.'],
      ),
      ul(
        '**Stun run-through**: hit a touch higher so the cue ball follows on a little after contact.',
        '**Stun back**: hit slightly lower so it comes back a little. Between screw and stun there is a whole range.',
      ),
    ]),

    lesson('screw', 'Screw (draw)', 'Make the cue ball come back.', [
      p('**Screw** puts backspin on the cue ball by hitting it low. It still slides forward, but it is spinning backwards; after contact, the spin pulls it back.'),
      steps(
        ['Lower the bridge', 'Flatten your bridge hand so the tip sits low, about halfway between the centre and the bottom of the cue ball.'],
        ['Keep it level', 'Keep the cue as level as you can. Raising the butt makes the cue ball jump.'],
        ['Follow through', 'Accelerate through the ball with a long follow-through: 20–30 cm.'],
      ),
      ul(
        'More pace, a lower strike and a shorter distance to the object ball all give more screw.',
        'Over long distances the backspin wears off before contact. Hit lower and firmer.',
        'On a cut, screw pulls the cue ball back from the 90° line.',
      ),
      mistake('Jabbing at the cue ball and stopping the cue. Screw comes from a smooth follow-through, not force.'),
    ]),

    lesson('top', 'Top (follow)', 'Make the cue ball run on after contact.', [
      p('Hit **above centre** and the cue ball rolls forward with topspin. After contact it keeps rolling forward, following the object ball’s direction.'),
      ul(
        'Raise your bridge slightly (lift your knuckles) to strike higher.',
        'Top makes the cue ball travel further after contact: use less pace than you think.',
        'On straight pots into a corner, top follows the object ball into the pocket: an in-off. Use stun instead.',
      ),
      pro('Top is the most reliable way to come off cushions predictably. Many breaks are built on gentle top-spin position shots.'),
    ]),

    lesson('tangent-line', 'The 90° rule', 'Predict the cue ball’s path on every cut.', [
      fig('tangent-line', 'On a cut, a stunned cue ball leaves along the 90° line. Top bends it forward, screw bends it back.', true),
      p('At the moment of contact, imagine a line at **90°** to the object ball’s path, through the ghost ball. That’s the **tangent line**. A stunned cue ball travels along it.'),
      ul(
        '**Stun**: along the tangent line.',
        '**Top**: starts along the tangent, then bends forward.',
        '**Screw**: starts along the tangent, then bends back.',
        '**Full-ball pots** send the cue ball almost straight on (top) or back (screw); **thin cuts** send it almost along the tangent whatever you do.',
      ),
      tip('With a naturally rolling cue ball on cuts between ¼ and ¾ ball, the cue ball leaves about **30°** off the object ball’s line. It’s a handy rule of thumb.'),
    ]),

    lesson('side', 'Side spin off cushions', 'Running side and check side.', [
      p('**Side** is striking left or right of centre. It has little effect on the cue ball’s path across the cloth, but a big effect when it hits a **cushion**.'),
      fig('side-off-cushion', 'Off a cushion: no side gives equal angles in and out. Running side widens the angle; check side narrows it.', true),
      ul(
        '**Running side** spins the cue ball the way it’s travelling along the cushion: it comes off wider and faster.',
        '**Check side** spins it against that direction: it comes off narrower and slower.',
        'With no side and medium pace, the angle in roughly equals the angle out.',
      ),
      compare(
        ['When you need a different angle off a cushion', 'When it opens a better path to position', 'With a smooth, straight stroke'],
        ['When centre ball would do', 'On long pots, where squirt spoils the aim', 'To show off'],
        'Use side', 'Avoid side',
      ),
    ]),

    lesson('squirt-swerve', 'Squirt, swerve and allowing for them', 'Why side pushes the cue ball off line.', [
      fig('squirt-swerve', 'With right-hand side the cue ball first squirts to the left, then swerves back to the right.', true),
      ul(
        '**Squirt**: striking off-centre pushes the cue ball slightly the opposite way. Right side → squirts left.',
        '**Swerve**: as it slows, the cue ball curves back in the direction of the side. More with a raised cue and slower pace.',
        'Over a short distance the squirt wins; over a long distance swerve can cancel it out.',
      ),
      tip('Practise the same pot with left, centre and right side, and notice how you need to adjust. The adjustment depends on your cue, pace and distance, so only practice tells you.'),
    ]),

    lesson('special-strokes', 'Drag, deep screw and massé', 'Specialist shots for when you need them.', [
      ul(
        '**Drag shot**: hit low and quite firm on a long shot. The backspin slows the cue ball, which then rolls gently to the object ball. It keeps the cue ball on line on slow cloth and lets you hit firmly yet arrive slowly.',
        '**Deep screw**: maximum backspin, low strike, long follow-through: for screwing back the length of the table.',
        '**Swerve shot**: raise the butt a little and use side to bend the cue ball around a ball. Useful when escaping snookers.',
        '**Massé**: a very steep cue with heavy side for a big curve. Rare in snooker, and it can damage the cloth: many clubs don’t allow it.',
      ),
      rule('Making the cue ball **jump** over a ball is a foul in snooker. So is a push stroke.'),
    ]),

    lesson('spin-lab', 'Try it: the spin lab', 'Move the tip and see where the cue ball goes.', [
      p('Drag the blue tip point on the cue ball (or use the sliders), then play the shot. Try stun on the straight pot, then screw and top. Switch to the cut pot and add side to see how it changes the angle off the cushions.'),
      lab('spin'),
      remember('Every one of these shots needs the same straight cue action. Spin only works if the cue goes where you aimed it.'),
    ]),
  ],
  quiz: [
    { q: 'Where do you strike the cue ball for stun?', options: ['Well above centre', 'Just below centre', 'Far left', 'At the very bottom edge'], answer: 1, why: 'Stun is just below centre, so the cue ball arrives sliding with no spin.' },
    { q: 'On a cut shot, a stunned cue ball leaves…', options: ['Straight on', 'Along the 90° tangent line', 'Back towards you', 'Into the pocket'], answer: 1, why: 'With no spin at contact, the cue ball leaves at 90° to the object ball’s path.' },
    { q: 'Running side off a cushion makes the angle…', options: ['Wider', 'Narrower', 'Exactly the same', 'Zero'], answer: 0, why: 'Running side widens the angle; check side narrows it.' },
    { q: 'What is a miscue?', options: ['A foul worth 4 points', 'The tip sliding off the cue ball', 'Hitting the wrong ball', 'A type of rest'], answer: 1, why: 'Striking too far from the centre, or without chalk, makes the tip slide off.' },
    { q: 'Is a jump shot allowed in snooker?', options: ['Yes', 'No, it’s a foul', 'Only in the Shoot Out', 'Only in doubles'], answer: 1, why: 'Making the cue ball jump over a ball is a foul.' },
  ],
};
