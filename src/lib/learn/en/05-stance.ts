import type { Chapter } from '../types';
import { compare, fig, lesson, mistake, ol, p, pro, remember, steps, table, tip, ul } from '../build';

export const stanceGripBridge: Chapter = {
  slug: 'stance-grip-bridge',
  track: 'play',
  title: 'Stance, grip and bridge',
  short: 'Dominant eye, feet, body, grip, bridge and sighting: the body position every shot is built on.',
  intro: 'Every good shot starts before you move the cue. A solid, comfortable, repeatable position lets your arm swing straight without fighting your body. Instructions are for right-handed players; left-handers mirror everything.',
  level: 'beginner',
  ball: 'blue',
  lessons: [
    lesson('dominant-eye', 'Find your dominant eye', 'A 10-second test that tells you where to put your head.', [
      p('Most people see more with one eye than the other. Knowing which one helps you line your head up with the cue.'),
      fig('dominant-eye', 'The triangle test: the eye that still sees the target through the gap is your dominant eye.', true),
      ol(
        'Make a small triangle with your thumbs and first fingers, arms stretched out.',
        'With both eyes open, look at a small object across the room through the triangle.',
        'Close your left eye. If the object stays in the triangle, your right eye is dominant.',
        'Now close your right eye instead. If the object stays, your left eye is dominant.',
      ),
      tip('If neither eye clearly wins, that’s normal too: put the cue under the centre of your chin.'),
    ]),

    lesson('stance', 'The stance', 'Feet, legs and body: still, balanced and in line.', [
      fig('stance-side', 'A classic stance from the side: low over the cue, bridge arm straight, the cue arm hanging straight down.', true),
      steps(
        ['Stand behind the shot', 'Stand a step back, looking along the line from the cue ball through the object ball.'],
        ['Right foot on the line', 'Put your right foot on the line of the shot, pointing out at about 45°.'],
        ['Left foot forward', 'Step your left foot forward and to the left, roughly shoulder width from the right, knee slightly bent.'],
        ['Bend from the hips', 'Lower your upper body towards the table while keeping the cue on the line.'],
        ['Bridge hand down', 'Place your bridge hand on the cloth with your arm straight, about a hand’s length from the cue ball.'],
        ['Chin down', 'Lower your chin until it is just above the cue: from 2–3 cm to touching, whatever is comfortable.'],
      ),
      fig('feet', 'Feet from above: the right foot on the line of the shot, the left foot forward and to the left.'),
      ul(
        '**Weight**: balanced across both feet, with a little on the bridge hand. Nobody should be able to push you off balance.',
        '**Back leg**: straight, or nearly. It stops you swaying.',
        '**Front leg**: relaxed, bent at the knee.',
        '**Hips**: turned slightly, so your cue arm has room to swing past your body.',
      ),
      mistake('Standing square to the table, facing the shot. Your hip blocks the cue arm, and the cue swings across the line instead of straight through it.'),
    ]),

    lesson('grip', 'The grip', 'Loose, relaxed, and in the right place on the butt.', [
      fig('grip', 'A relaxed grip: thumb and first two fingers do the work, the others only rest on the cue.', true),
      ul(
        'Hold the cue mainly with your **thumb and first two fingers**. The other fingers touch the cue lightly or not at all.',
        'Grip it in the right place: when the tip is at the cue ball, your **forearm should hang straight down**, at 90° to the cue.',
        'Keep your wrist straight, neither curled in nor bent out.',
        'Grip loosely. As you strike, the cue may slide slightly through your fingers at the back of the swing, which is fine.',
      ),
      table(['If your grip is…', 'What happens'], [
        ['Too far back', 'The cue rises at the end of the stroke; the tip dips and you hit lower than you meant.'],
        ['Too far forward', 'Your arm gets cramped and the stroke gets short and jabby.'],
        ['Too tight', 'Your forearm tightens and the cue wobbles off line.'],
      ]),
      tip('Grip pressure test: you should be able to feel the weight of the cue swinging. If your knuckles go white, relax.'),
    ]),

    lesson('bridge', 'The bridge', 'A firm, steady guide for the front of the cue.', [
      fig('bridge', 'The standard open bridge from the front and from the side.', true),
      steps(
        ['Spread', 'Place your hand flat on the cloth and spread your fingers wide.'],
        ['Grip the cloth', 'Press your fingertips down and pull them back slightly so your knuckles rise.'],
        ['Cock the thumb', 'Raise your thumb and press it tight against the side of your first finger. This makes a V-shaped groove.'],
        ['Lay the cue', 'Rest the cue in the V. It should slide freely but not move sideways.'],
      ),
      table(['Bridge length (hand to cue ball)', 'Use it for'], [
        ['15–20 cm', 'Delicate touch shots and when balls are close'],
        ['20–30 cm', 'Most shots'],
        ['30–40 cm', 'Power shots, long screw and big breaks of the pack'],
      ]),
      p('**Bridge height** sets where your tip hits the cue ball. Raise the V (lift your knuckles) to strike higher for top. Lower it (flatten the hand) to strike lower for screw. Keep the cue as level as you can either way.'),
      mistake('A wobbly bridge with a loose thumb. If the cue can slide sideways in the V, it will.'),
    ]),

    lesson('special-bridges', 'Special bridges', 'Over a ball, on the cushion and with the rest.', [
      fig('special-bridges', 'Three special bridges for awkward positions.', true),
      ul(
        '**Over a ball**: when another ball sits just behind the cue ball, stand your bridge up on your fingertips, high enough for the cue to clear the ball. Strike down onto the cue ball and keep your stroke short and smooth.',
        '**On the cushion (rail bridge)**: when the cue ball is near or against a cushion, lay your hand flat on the rail and guide the cue between your thumb and first finger, or between your first and second fingers.',
        '**Looped bridge**: some players curl the first finger over the cue for extra control on firm shots. It’s less common in snooker than in pool.',
        '**The rest**: for long shots. See the equipment chapter.',
      ),
      tip('When the cue ball is tight on the cushion, you can only hit the top part of it. Expect less screw and a stronger natural roll.'),
    ]),

    lesson('sighting', 'Sighting and head position', 'Where your eyes sit over the cue, and keeping still.', [
      fig('sighting', 'Two ways to line up: cue under the centre of the chin (most players) or under the dominant eye.', true),
      p('Most players put the cue under the **centre of the chin**. Some with a strong dominant eye place it slightly towards that eye. Either works: what matters is that you do it the same way every time.'),
      ul(
        'Keep your head **still** from the moment you settle until well after the cue ball has gone.',
        'Look along the cue, not across it: your eyes should be level, not tilted.',
        'Your chin can touch the cue or sit a few centimetres above it. Lower usually helps accuracy.',
      ),
      pro('Many top players keep their chin on the cue at the end of every shot and stay down until the object ball drops. Lifting early is the most common cause of missed pots.'),
    ]),

    lesson('stance-checklist', 'Your body checklist', 'A quick check before every practice session.', [
      compare(
        ['Right foot on the line of the shot', 'Bridge arm straight and firm', 'Forearm vertical at the moment of contact', 'Chin low, head still', 'Cue as level as possible', 'Grip relaxed'],
        ['Standing square to the table', 'Elbow sticking out sideways', 'Grip too far back or too tight', 'Head bobbing up as you strike', 'Bridge wobbling', 'Body swaying with the stroke'],
        'Do', 'Don’t',
      ),
      remember('Ask a friend to film you from the side and from behind. The camera shows what you can’t feel.'),
    ]),
  ],
  quiz: [
    { q: 'Where should your forearm be when the tip reaches the cue ball?', options: ['Pointing forward', 'Hanging straight down at about 90° to the cue', 'Pointing back', 'It doesn’t matter'], answer: 1, why: 'Grip the cue where your forearm hangs vertically at contact.' },
    { q: 'For a right-handed player, which foot goes on the line of the shot?', options: ['Left', 'Right', 'Neither', 'Both'], answer: 1, why: 'The right foot sits on the line, turned out; the left steps forward and left.' },
    { q: 'To strike lower on the cue ball (for screw), what do you do with the bridge?', options: ['Raise it', 'Lower it, flattening the hand', 'Lengthen it', 'Nothing'], answer: 1, why: 'A lower bridge puts the tip lower, keeping the cue level.' },
    { q: 'Which part of the hand mainly holds the cue?', options: ['Thumb and first two fingers', 'All four fingers tightly', 'The palm', 'Little finger'], answer: 0, why: 'A light grip with the thumb and first two fingers keeps the forearm relaxed.' },
  ],
};
