import type { Chapter } from '../types';
import { compare, fig, lab, lesson, mistake, ol, p, pro, remember, rule, steps, table, tip, ul } from '../build';

export const foulsAndPenalties: Chapter = {
  slug: 'fouls-and-penalties',
  track: 'know',
  title: 'Fouls, snookers and free balls',
  short: 'Every foul, what it costs, your options after one, free balls and the miss rule.',
  intro: 'A foul hands points to your opponent and often the table too. Knowing the rules protects you, and it shows you how to use them: that is what a snooker is for.',
  level: 'beginner',
  ball: 'pink',
  lessons: [
    lesson('penalties', 'What a foul costs', 'The 4-to-7 rule for working out penalty points.', [
      p('Every foul gives points to your opponent. The penalty is the value of the **ball on**, or of the highest-value ball involved in the foul if that is higher. It is never less than **4** and never more than **7**.'),
      rule('Penalty = the highest value of: the ball on, the ball hit first, any ball wrongly potted, any ball forced off the table. **Minimum 4, maximum 7.**', 'The 4-to-7 rule'),
      table(['What happened', 'Penalty'], [
        ['On a red, missed every ball', '4 (a red is worth 1, but the minimum is 4)'],
        ['On a red, hit the black first', '7'],
        ['On the blue in the colours stage, went in-off', '5'],
        ['On the pink, potted the black', '7'],
        ['On the yellow, hit the green first', '4'],
      ]),
      remember('Fouls add to your opponent’s score. Nothing is taken off yours.'),
    ]),

    lesson('foul-list', 'Every foul, in plain words', 'The full list, from in-offs to both feet off the floor.', [
      fig('foul-icons', 'The common fouls. Any one of them ends your turn and gives your opponent at least 4 points.', true),
      ul(
        '**Missing the ball on**: the cue ball must hit a ball on first.',
        '**Hitting the wrong ball first**: for example, hitting a colour when you are on a red.',
        '**Potting a ball that isn’t on**: for example, potting a colour when you are on a red.',
        '**In-off**: potting the cue ball.',
        '**Forcing any ball off the table**.',
        '**Touching any ball** with your hand, clothing, the rest or anything other than the cue tip on the cue ball.',
        '**Push stroke**: the tip is still touching the cue ball when it hits the object ball, or touches it twice.',
        '**Jump shot**: the cue ball jumps over any part of a ball before hitting the ball on.',
        '**Both feet off the floor** while you play. At least one foot must be touching the floor.',
        '**Playing before the balls have stopped**, or before the referee has finished re-spotting.',
        '**Playing from outside the D** when you have ball in hand.',
        '**Hitting two balls at the same time**, unless both are reds (or one is the free ball and the other the ball on).',
        '**Playing out of turn**, or with a wrongly spotted ball.',
        '**Snookering your opponent behind the free ball** (except when only the pink and black are left).',
      ),
      mistake('Leaning over and brushing a ball with your sleeve or waistcoat. It’s a foul even if the ball moves only a millimetre. Hold your clothing out of the way on stretch shots.'),
      tip('Call your own fouls if the referee misses them. It is part of the game’s tradition, and players respect it.'),
    ]),

    lesson('after-a-foul', 'Your options after a foul', 'Play on, give the shot back, or put the balls back.', [
      p('When your opponent fouls, you score the penalty and then **choose**:'),
      steps(
        ['Play from where the balls are', 'Take the shot yourself, if the position suits you.'],
        ['Make them play again', 'Ask your opponent to play the next shot from this position. Useful when you have been left in a nasty spot.'],
        ['Put the balls back (after a miss)', 'If the referee called "foul and a miss", you can ask for the balls to be replaced and your opponent to try again.'],
        ['Take a free ball', 'If you are snookered after the foul, you may nominate any ball as the ball on.'],
      ),
      rule('After an **in-off** or the cue ball going off the table, you have the cue ball **in hand**: place it anywhere in the D.'),
      pro('Before choosing, ask: can I pot from here? If not, which position would be harder for my opponent? Sending them back in is often the strongest option.'),
    ]),

    lesson('snookers-free-ball', 'Snookers and the free ball', 'Being snookered, and what happens when it follows a foul.', [
      p('You are **snookered** when a ball that isn’t on blocks a straight-line path from the cue ball to every ball on. To hit the ball on, you must go off a cushion or bend the cue ball.'),
      fig('snookered', 'Snookered: the green blocks every straight path to the red, so the cue ball must come off a cushion.', true),
      p('Laying a snooker is a skill: if your opponent fails to escape and hits the wrong ball, you collect penalty points. That’s how players come back from behind.'),
      rule('If your opponent fouls and leaves you snookered (you can’t hit both sides of any ball on in a straight line), the referee calls **free ball**. You may nominate any other ball to act as the ball on.', 'Free ball'),
      fig('free-ball', 'Free ball: after a foul the brown hides every red, so the player nominates the yellow. It counts as a red (1 point).', true),
      ul(
        'While reds remain, the free ball counts as a **red** (1 point), and then you play a colour as normal.',
        'In the colours stage it counts as the **colour on** (for example, 2 if you are on the yellow), and then the real ball on is still to come.',
        'A potted free ball is re-spotted (unless it is a red).',
        'You can still decline the free ball and play normally, or make your opponent play again.',
      ),
      mistake('Using the free ball to snooker your opponent. It’s a foul, unless only the pink and black are left.'),
    ]),

    lesson('miss-rule', 'Foul and a miss', 'Why you must really try to hit the ball on.', [
      p('The rules say you must try your best to hit the ball on. If the referee thinks you didn’t make a good enough attempt, they call **"foul and a miss"**. Your opponent gets the penalty and may ask for the balls to be put back for you to try again.'),
      rule('If you have a clear, direct shot at the ball on (you can hit it full in a straight line) and miss it **three times in a row**, you lose the frame. The referee warns you after the second miss.', 'The three-miss rule'),
      ul(
        'The miss rule is how the game stops players missing on purpose to leave a safe position.',
        'Referees normally don’t call a miss when, before or after the shot, either player already needs snookers, unless the miss looks deliberate.',
        'Some amateur leagues play without the miss rule. Check the rules of your competition.',
      ),
      tip('Escaping a snooker? Aim to hit the ball on, firmly enough to reach it. Many misses come from playing too softly or too clever.'),
    ]),

    lesson('touching-push-jump', 'Touching ball, push and jump', 'Three special situations, explained.', [
      p('If the cue ball comes to rest **touching** another ball, the referee calls **touching ball**. You must play away from it without moving it.'),
      fig('touching-ball', 'Touching ball: play away from the red without moving it. If the touching red is the ball on, it counts as hit.'),
      ul(
        'If the ball it touches is a ball on, you don’t have to hit any other ball. The touching ball counts as hit.',
        'If that ball moves because of your shot, it is a push stroke: a foul.',
        'If the cue ball touches a ball that is **not** on, you must still hit a ball on.',
      ),
      compare(
        ['Smooth stroke, tip leaves the cue ball before it hits the object ball', 'With the balls very close (but not touching), a fine cut is allowed', 'Playing over a ball with a raised bridge, landing nothing'],
        ['Pushing the cue ball along with the tip still on it (push)', 'Hitting the cue ball twice (double hit)', 'Making the cue ball jump over a ball (jump shot)'],
        'Fine', 'Foul',
      ),
    ]),

    lesson('points-remaining', 'Points remaining and needing snookers', 'Working out if the frame can still be won.', [
      p('When the score gap is bigger than the points left on the table, the player behind **needs snookers**: they need their opponent to give away penalty points.'),
      ol(
        'Count the reds left. Each is worth 8 at most (the red plus the black).',
        'Add 27 for the six colours.',
        'If you are on a colour right now (just after a red), add 7 more.',
        'In the colours stage, add up only the colours still on the table.',
      ),
      lab('snookers'),
      remember('"Snookers required" doesn’t mean the frame is over. Comebacks from needing two or three snookers happen in professional matches every season.'),
    ]),
  ],
  quiz: [
    { q: 'You are on a red and miss every ball. What is the penalty?', options: ['1', '4', '7', 'No penalty'], answer: 1, why: 'The value of a red is 1, but the minimum penalty is 4.' },
    { q: 'You are on the pink and pot the black. What is the penalty?', options: ['6', '7', '4', '13'], answer: 1, why: 'The highest value involved is the black: 7.' },
    { q: 'What happens after an in-off?', options: ['Your opponent has the cue ball in hand in the D', 'The cue ball is placed on the brown spot', 'You play again', 'The frame restarts'], answer: 0, why: 'After an in-off, the next player plays from in hand in the D.' },
    { q: 'You get a free ball while reds are still on the table. What is it worth if you pot it?', options: ['Its own value', '1, like a red', '4', 'Nothing'], answer: 1, why: 'With reds on the table, the free ball counts as a red: 1 point.' },
    { q: 'How many misses in a row from a clear shot lose you the frame?', options: ['2', '3', '4', 'There is no limit'], answer: 1, why: 'The three-miss rule: the referee warns you after the second.' },
  ],
};
