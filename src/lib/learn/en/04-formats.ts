import type { Chapter } from '../types';
import { fig, lesson, ol, p, pro, remember, rule, stats, table, tip, ul } from '../build';

export const formats: Chapter = {
  slug: 'formats-and-competitions',
  track: 'know',
  title: 'Formats and competitions',
  short: '15-red, 10-red, 6-red, the Shoot Out, doubles, and how the pro and amateur game is organised.',
  intro: 'The same table can host very different games. Here is every common format, what changes in each, and how players climb from club leagues to the professional tour.',
  level: 'beginner',
  ball: 'brown',
  lessons: [
    lesson('fifteen-red', 'Standard snooker (15 reds)', 'The full game played in every major championship.', [
      p('Everything in the first three chapters describes standard snooker: 15 reds, six colours, a maximum break of 147. A frame can take anywhere from ten minutes to well over an hour.'),
      stats(['15', 'Reds'], ['147', 'Maximum'], ['Best of 7–35', 'Typical match lengths']),
      p('Matches are played over an odd number of frames so there is always a winner. Early rounds of professional events are often best of 7 or 9; the World Championship final is best of 35, played over two days.'),
    ]),

    lesson('short-formats', '10-red and 6-red', 'The same rules with fewer reds: quicker frames, bigger swings.', [
      fig('racks', 'Fewer reds, shorter frames. The pack is a smaller triangle in the same place.', true),
      table(['', '15-red', '10-red', '6-red'], [
        ['Reds', '15', '10', '6'],
        ['Maximum break', '147', '107', '75'],
        ['Rack', '5 rows', '4 rows', '3 rows'],
        ['Typical frame', '20–35 min', '15–20 min', '10–15 min'],
      ]),
      p('The rules are the same as standard snooker. With fewer reds, every safety battle and every mistake matters more, and frames finish quickly, which suits clubs, TV and leagues with limited table time.'),
      ul(
        '**6-red** has its own world championship, held in Thailand since 2008.',
        '**10-red** is popular in amateur events and some women’s and junior competitions.',
        'Points remaining at the start: 6 × 8 + 27 = 75; 10 × 8 + 27 = 107.',
      ),
      tip('Short formats are great practice for break-off and safety: there are fewer reds to hide behind, so position matters from the first shot.'),
    ]),

    lesson('shoot-out', 'The Shoot Out', 'One frame, ten minutes, a shot clock on every shot.', [
      p('The **Snooker Shoot Out** is a fast, single-frame event on the professional tour. It uses all 15 reds, but the clock changes everything.'),
      fig('shot-clock', 'The shot clock counts down on every shot. Run out of time and it’s a foul.'),
      ol(
        'Each match is **one frame** with a **10-minute** frame clock.',
        'For the first 5 minutes each shot must be played within **15 seconds**; in the last 5 minutes, within **10 seconds**.',
        'On every shot you must **pot a ball or make a ball hit a cushion**, or it’s a foul.',
        'After **any** foul, your opponent gets the cue ball **in hand anywhere on the table**, not just in the D.',
        'Running out of time on a shot is a foul: penalty points and ball in hand to your opponent.',
        'When the frame clock runs out, the player ahead wins. If the scores are level, a **blue-ball shoot-out** decides it: each player tries to pot the blue from its spot with the cue ball in the D.',
      ),
      remember('In the Shoot Out, safety play is risky: every foul hands your opponent ball in hand anywhere.'),
    ]),

    lesson('doubles', 'Doubles (four-handed snooker)', 'Two pairs, a fixed order, and when partners can talk.', [
      fig('doubles-order', 'The players take turns in a fixed order: A1, B1, A2, B2, then back to A1.'),
      ul(
        'Two teams of two. The order of play is set at the start of each frame and stays the same until the frame ends.',
        'Each team breaks off in alternate frames.',
        'Partners may talk tactics, but **not** while one of them is at the table, from the first shot of a turn to the end of it.',
        'After a foul, if the next team asks the offender to play again, the same player who fouled plays again.',
        'If a frame goes to a re-spotted black, the team that plays first chooses which of its players takes the shot.',
      ),
      tip('Plan with your partner before your turn: which red, what safety, who leaves what for whom. Then trust their choice when they’re down on the shot.'),
    ]),

    lesson('pro-tour', 'The professional tour and rankings', 'How professional snooker is organised.', [
      p('The professional game is run by the **World Snooker Tour (WST)**, with the rules set by the **WPBSA**. Around 128 players hold a **tour card**, which usually lasts two seasons.'),
      ul(
        '**Rankings** are based on prize money earned over the last two years, a rolling list that updates after each ranking event.',
        'The top 16 are seeded, so they avoid each other in early rounds and go straight into the main stages of many events.',
        'The **Triple Crown** is the World Championship, the UK Championship and the Masters. The World Championship has been played at the Crucible Theatre in Sheffield since 1977.',
        'Players who lose their card can win it back at **Q School**, a series of open qualifying events, or through amateur championships and tours.',
        'There are also tours for women (World Women’s Snooker) and seniors.',
      ),
      pro('Follow the tour on the Live scores page of this site: every running event, round by round.'),
    ]),

    lesson('amateur-india', 'Amateur snooker and India', 'Leagues, ranking events and the national federation.', [
      p('Most players start in **club leagues**: weekly team matches, often with a **handicap** (a head start in points) so players of different standards can have a close game.'),
      ul(
        'Internationally, amateur snooker is run by the **WSF** (World Snooker Federation) and the **IBSF** (International Billiards & Snooker Federation), with world championships for men, women, juniors and seniors.',
        'In India, the **Billiards and Snooker Federation of India (BSFI)** runs the national championships, with state associations running state-level events and selection.',
        'India’s Pankaj Advani has won world titles in both billiards and snooker.',
        'Tournament registrations for Indian events are on the Registration page of this site.',
      ),
      tip('To start competing: join a club, enter its handicap competitions, then your state ranking events. Entry is usually open, but you may need to register with your state association.'),
    ]),

    lesson('formats-compared', 'Formats at a glance', 'Every format side by side.', [
      table(['Format', 'Reds', 'Max break', 'What’s different'], [
        ['Standard', '15', '147', 'The full game'],
        ['10-red', '10', '107', 'Smaller pack, quicker frames'],
        ['6-red', '6', '75', 'Very quick; one mistake can lose the frame'],
        ['Shoot Out', '15', '147', '10-minute frame, shot clock, ball in hand anywhere after a foul'],
        ['Doubles', '15', '147', 'Two pairs in a fixed order'],
      ]),
      rule('Every event can add its own rules (time limits, break-off rules, handicaps). Always read the event rules before you play.'),
    ]),
  ],
  quiz: [
    { q: 'What is the maximum break in 6-red snooker?', options: ['75', '107', '147', '60'], answer: 0, why: '6 reds × 8 + 27 for the colours = 75.' },
    { q: 'In the Shoot Out, what happens after any foul?', options: ['Ball in hand in the D', 'Ball in hand anywhere on the table', 'Free ball', 'Nothing'], answer: 1, why: 'Every foul in the Shoot Out gives the opponent ball in hand anywhere.' },
    { q: 'In doubles, when may partners not talk tactics?', options: ['Ever', 'While one of them is at the table during their turn', 'Between frames', 'Before the break-off'], answer: 1, why: 'Partners may confer, but not while the striker is at the table during their turn.' },
    { q: 'How are professional world rankings calculated?', options: ['By frames won', 'By prize money over the last two years', 'By the number of centuries', 'By a panel vote'], answer: 1, why: 'The official rankings are a rolling two-year prize money list.' },
  ],
};
