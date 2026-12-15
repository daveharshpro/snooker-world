import type { Chapter } from '../types';
import { compare, fig, lesson, mistake, p, pro, remember, rule, stats, table, tip, ul } from '../build';

export const tableAndEquipment: Chapter = {
  slug: 'table-and-equipment',
  track: 'know',
  title: 'The table and equipment',
  short: 'The table, its markings, the 22 balls, the cue, the rests and the cloth.',
  intro: 'Before the first shot, get to know what you are playing on and with. Every marking on the table has a job, and the cloth itself changes how the balls roll.',
  level: 'beginner',
  ball: 'green',
  lessons: [
    lesson('the-table', 'The table and its markings', 'A full-size table, the baulk line, the D and the six spots.', [
      p('A full-size snooker table has a playing area of **3569 mm × 1778 mm** (11 ft 8½ in × 5 ft 10 in). Six pockets sit around it: one in each corner and one in the middle of each long side. The cushions are the rubber rails the balls bounce off.'),
      stats(['3.57 m', 'Long'], ['1.78 m', 'Wide'], ['6', 'Pockets'], ['22', 'Balls']),
      fig('table-layout', 'Watch the balls take their starting places. The six coloured balls each have their own spot.', true),
      p('The end you break from is the **baulk end**. The cushion there is the baulk cushion, and the one at the far end is the **top cushion**.'),
      ul(
        '**Baulk line**: a straight line across the table, 737 mm (29 in) from the baulk cushion.',
        '**The D**: a half circle on the baulk line with a radius of 292 mm (11½ in). When you have "ball in hand", you place the cue ball anywhere inside it or on its lines.',
        '**Brown spot**: the middle of the baulk line. **Yellow** sits on the right-hand end of the D and **green** on the left, looking from the baulk end.',
        '**Blue spot**: the exact centre of the table.',
        '**Pink spot**: halfway between the blue spot and the top cushion.',
        '**Black spot**: 324 mm (12¾ in) from the top cushion.',
      ),
      tip('A quick way to remember the D: "**God Bless You**" — Green, Brown, Yellow from left to right, looking up the table from the baulk end.'),
      p('Smaller tables (often 10 ft, 9 ft or 6 ft) are common in clubs and homes. The rules are the same; only the distances shrink.'),
    ], 'Baulk line, D and six spots: green-brown-yellow on the D, blue in the centre, pink and black at the top.'),

    lesson('the-balls', 'The 22 balls and their values', 'Fifteen reds, six colours and one white cue ball.', [
      p('Snooker uses **22 balls**, each 52.5 mm across: 15 reds, 6 colours and the white **cue ball**. You only ever strike the cue ball with your cue. Every other ball is an "object ball".'),
      fig('ball-values', 'Each ball is worth a fixed number of points. The colours go up in value from yellow (2) to black (7).', true),
      table(['Ball', 'Points', 'How many'], [
        ['Red', '1', '15'], ['Yellow', '2', '1'], ['Green', '3', '1'], ['Brown', '4', '1'], ['Blue', '5', '1'], ['Pink', '6', '1'], ['Black', '7', '1'],
      ]),
      p('At the start of a frame, the reds are packed in a triangle with the front red as close to the pink as possible without touching it. The colours sit on their spots.'),
      remember('Add up a red and a black fifteen times (15 × 8 = 120), then all six colours (2 + 3 + 4 + 5 + 6 + 7 = 27): **147**, the maximum break.'),
    ]),

    lesson('the-cue', 'The cue', 'Parts of a cue, what it is made of, and choosing your first one.', [
      fig('cue-anatomy', 'A snooker cue from tip to bumper. Most are 145–147 cm (57–58 in) long.', true),
      ul(
        '**Tip**: a small leather pad, usually 9–10 mm across. This is the only part that should ever touch the cue ball.',
        '**Ferrule**: the brass or fibre collar that holds the tip.',
        '**Shaft**: usually ash (you can see the grain) or maple. It tapers towards the tip.',
        '**Joint**: on two-piece and three-quarter cues, so they fit in a case.',
        '**Butt**: the heavy end you hold, often ebony or another dark wood.',
      ),
      table(['Feature', 'Typical', 'Why it matters'], [
        ['Length', '145–147 cm', 'Long enough to reach; a short extension helps tall players.'],
        ['Weight', '475–540 g (17–19 oz)', 'Heavier feels steady, lighter feels lively. Pick what feels natural.'],
        ['Tip size', '9–10 mm', 'Smaller tips can make spin easier to see; larger tips feel more forgiving.'],
        ['Rule minimum', '914 mm (3 ft)', 'The rules only set a minimum length and ban anything that changes the cue’s shape.'],
      ]),
      tip('Chalk the tip before almost every shot, brushing the chalk on lightly. A chalked tip grips the cue ball; a shiny tip slides off it and **miscues**.'),
      pro('Pick a cue that is straight (roll it on a flat table and watch for wobble), has a tip in good shape and feels balanced in your hand. A good cue lasts for decades.'),
    ]),

    lesson('the-rests', 'Rests and extensions', 'Tools for shots you can’t reach with your normal bridge.', [
      p('When the cue ball is too far away, or another ball is in the way of your hand, you use a **rest**. Using one is part of the game, not a weakness: top players practise with them.'),
      fig('rests', 'The rests you’ll find on most club tables.', true),
      ul(
        '**Rest (cross)**: for long shots where your hand can’t reach.',
        '**Spider**: higher, for playing over a ball near the cue ball.',
        '**Swan**: a long neck for reaching over several balls.',
        '**Hook rest**: bent to curve around a ball that blocks a straight rest.',
        '**Extended rest and extensions**: a longer rest with a screw-on or slide-on extension for your cue.',
      ),
      tip('With the rest: lay it flat on the table, hold the cue with your thumb and first two fingers, with your elbow out to the side, and keep your chin over the cue to sight along it. Push smoothly; don’t jab.'),
      rule('A rest is equipment the rules allow. But if a rest touches a ball, that’s a foul, just as if your hand or clothing had touched it.'),
    ]),

    lesson('the-cloth', 'The cloth and the nap', 'Why the balls don’t roll the same way in every direction.', [
      p('Match tables use a napped woollen cloth. The fibres lie in one direction, from the baulk end towards the top cushion. This is called the **nap**.'),
      fig('nap', 'The nap runs from baulk to the top cushion. A slow ball rolling against it drifts a little.'),
      ul(
        'A ball rolling **with the nap** (towards the top cushion) runs truly.',
        'A ball rolling **against the nap**, slowly, tends to drift, especially when hit with side.',
        'Slow shots are affected most; firm shots hardly at all.',
        'Cloth gets slower in damp weather and faster when freshly ironed.',
      ),
      mistake('Rolling a slow ball across the table and blaming bad luck when it drifts off. On slow shots, allow for the nap.'),
      compare(
        ['Brush the cloth from baulk to top', 'Iron the cloth with the nap', 'Keep food, drink and chalk dust off'],
        ['Rub the cloth in circles', 'Sit on the table', 'Put a hot drink near the cushion'],
        'Care for the cloth', 'Damages the cloth',
      ),
    ]),
  ],
  quiz: [
    { q: 'How many points is the pink ball worth?', options: ['5', '6', '7', '4'], answer: 1, why: 'Yellow 2, green 3, brown 4, blue 5, pink 6, black 7.' },
    { q: 'Where is the blue spot?', options: ['On the baulk line', 'In the exact centre of the table', 'Next to the black', 'In the D'], answer: 1, why: 'The blue spot is the centre of the table.' },
    { q: 'Looking from the baulk end, which colour is on the right-hand end of the D?', options: ['Green', 'Brown', 'Yellow', 'Blue'], answer: 2, why: '"God Bless You": green, brown, yellow from left to right.' },
    { q: 'Which way does the nap run?', options: ['From the top cushion to baulk', 'From baulk to the top cushion', 'Across the table', 'It changes every frame'], answer: 1, why: 'The fibres lie from the baulk end towards the top cushion.' },
  ],
};
