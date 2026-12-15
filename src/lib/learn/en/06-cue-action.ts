import type { Chapter } from '../types';
import { compare, fig, lesson, mistake, ol, p, pro, remember, steps, table, tip, ul } from '../build';

export const cueAction: Chapter = {
  slug: 'cue-action',
  track: 'play',
  title: 'The cue action',
  short: 'Pendulum swing, pre-shot routine, pause, follow-through, eyes and pace.',
  intro: 'Your cue action is the movement that sends the cue through the ball. The goal is simple to say and takes years to master: the cue travels in a perfectly straight line, at the speed you choose, every time.',
  level: 'beginner',
  ball: 'pink',
  lessons: [
    lesson('pendulum', 'The pendulum swing', 'Only the forearm moves. Everything else stays still.', [
      fig('pendulum', 'The cue arm is a pendulum hinged at the elbow. Shoulder and upper arm stay still while the forearm swings.', true),
      ul(
        'Your **elbow** is the hinge. Your **forearm** swings back and forward like a pendulum.',
        'Your **shoulder** and **upper arm** stay still until the cue ball has gone.',
        'Your **wrist** stays relaxed and follows the forearm. Don’t flick it.',
        'Your elbow, the grip hand and the cue should all sit in one vertical plane, directly above the line of the shot.',
      ),
      mistake('Swinging from the shoulder or turning your body into the shot. It moves the cue off line, and it’s why so many beginners “steer” the cue ball.'),
      tip('Some top players let the elbow drop a little after contact for a longer follow-through. That’s fine: what matters is that nothing moves before the cue ball is struck.'),
    ]),

    lesson('pre-shot-routine', 'The pre-shot routine', 'Do the same things in the same order before every shot.', [
      steps(
        ['Decide', 'Standing up, decide the pot, the spin, the pace and where the cue ball should finish. Don’t get down until you’ve decided.'],
        ['Chalk', 'Chalk the tip lightly.'],
        ['Step into line', 'Walk into the shot along the line, cue already pointing where you want to go.'],
        ['Settle', 'Bridge, chin down, still. Check the tip is at the right height on the cue ball.'],
        ['Feather', 'Make 3 to 5 smooth practice strokes ("feathering"), bringing the tip close to the cue ball.'],
        ['Final look', 'Look at the object ball last, then deliver the cue.'],
      ),
      remember('A routine calms nerves. When the pressure is on, your body follows the habit you built in practice.'),
      pro('Count the rhythm of your routine. Under pressure, players speed up without noticing; a fixed count keeps you smooth.'),
    ]),

    lesson('backswing-pause', 'Backswing, pause and delivery', 'Smooth back, a moment’s stillness, then accelerate through.', [
      ol(
        '**Backswing**: draw the cue back slowly and straight. A longer backswing gives more power; a short one gives touch.',
        '**Pause**: stop for a moment at the back. This separates the backswing from the delivery and stops you snatching at the ball.',
        '**Delivery**: accelerate smoothly through the cue ball. The cue should still be gaining speed as it strikes.',
      ),
      compare(
        ['Slow, straight backswing', 'Clear pause at the back', 'Smooth acceleration through the ball'],
        ['Quick snatch back', 'No pause, so the delivery is rushed', 'Slowing down before contact (decelerating)'],
        'Smooth', 'Snatchy',
      ),
      tip('If your stroke feels rushed, try saying “back… pause… through” in your head on each shot during practice.'),
    ]),

    lesson('follow-through', 'Follow-through and staying down', 'The stroke doesn’t stop when it hits the ball.', [
      p('After contact, let the cue carry on through the line of the shot, usually 15–20 cm for a normal shot, and further for screw or power shots. Then **stay down**: keep still until the object ball has reached the pocket.'),
      ul(
        'Your follow-through shows where the cue was going. If it finishes off to one side, so did the cue ball.',
        'Stopping the cue at the ball (“jabbing”) usually makes the tip waver at contact.',
        'Staying down stops you lifting your head and body during the stroke.',
      ),
      mistake('Getting up to watch the ball go in. You move before the cue has finished, and the shot goes off line. Stay down; you’ll hear it drop.'),
    ]),

    lesson('eyes', 'Where to look', 'Cue ball while feathering, object ball last.', [
      p('Your eyes move between the cue ball and the object ball while you feather, checking the tip and the line. Most top players finish by looking at the **object ball** as they deliver the cue.'),
      ol(
        'Settle and look at the cue ball: check where the tip will strike.',
        'Look at the contact point on the object ball: check the line.',
        'Move your eyes between the two during the practice strokes.',
        'On the pause, fix your eyes on the object ball and deliver.',
      ),
      tip('Some players look at the cue ball last on very short or delicate shots. Experiment in practice and stick with what works for you.'),
    ]),

    lesson('straight-cueing', 'Straight cueing', 'The skill under every other skill, and how to test it.', [
      fig('straight-cueing', 'The classic test: from the brown spot, over the blue, pink and black spots, off the top cushion and straight back to the cue tip.', true),
      steps(
        ['Set up', 'Place the cue ball on the brown spot (no other balls).'],
        ['Play', 'Hit it with centre ball, medium pace, over the blue, pink and black spots.'],
        ['Watch it come back', 'It should come off the top cushion and back over the spots to your tip.'],
        ['Check', 'If it comes back to one side, your cue went across the line. Check your stance, grip and elbow.'],
      ),
      ul(
        '**Bottle drill**: feather through the neck of an empty bottle without touching it.',
        '**Line drill**: practise strokes along the baulk line or a cushion, keeping the tip right on it.',
        '**Mirror drill**: practise your stroke facing a mirror to see if the cue moves sideways.',
      ),
    ]),

    lesson('pace', 'Pace: how hard to hit', 'Control the speed and you control the cue ball.', [
      p('Pace is how hard you hit. Every positional shot depends on getting it right. A simple way to describe pace is by how far the cue ball would travel on its own, in table lengths:'),
      table(['Pace', 'Cue ball travels about', 'Used for'], [
        ['Very soft', 'Half a table', 'Touch safeties, gentle pots near the pocket'],
        ['Soft', 'One table length', 'Most positional shots in a break'],
        ['Medium', 'Two lengths (up and back)', 'Straight-cueing drill, longer positional shots'],
        ['Firm', 'Three to four lengths', 'Screw shots, opening the pack'],
        ['Power', 'Five lengths or more', 'Break-off, power screws, long cannons'],
      ]),
      tip('Smoothness, not effort, gives power. Lengthen your backswing for more pace instead of hitting harder with your shoulder.'),
      pro('Practise “pace to a cushion”: roll the cue ball from baulk to stop as close to the top cushion as possible without touching it. Then try stopping it on each spot.'),
    ]),
  ],
  quiz: [
    { q: 'Which joint works as the hinge in a good cue action?', options: ['Shoulder', 'Elbow', 'Wrist', 'Hip'], answer: 1, why: 'The forearm swings from the elbow like a pendulum.' },
    { q: 'Why pause at the end of the backswing?', options: ['To rest', 'To stop the delivery being rushed or snatched', 'It’s required by the rules', 'To chalk'], answer: 1, why: 'The pause separates back and forward, so the delivery is smooth.' },
    { q: 'Where do most top players look as they deliver the cue?', options: ['The cue ball', 'The object ball', 'The pocket', 'The tip'], answer: 1, why: 'Most look at the object ball last.' },
    { q: 'What does a crooked return in the brown-spot drill tell you?', options: ['The table is broken', 'The cue went across the line', 'You hit too hard', 'Nothing'], answer: 1, why: 'A straight stroke sends the cue ball straight back.' },
  ],
};
