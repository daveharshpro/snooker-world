/**
 * Table scenes for the Learn pages. Every position comes from real table geometry
 * (WPBSA dimensions, ghost-ball contact points, mirror angles); full-table views draw
 * the balls a little larger than life (FR) so they stay visible on a phone.
 */
import {
  BAULK, FULL_VIEW, H, MID, POCKETS, R, SPOTS, W, Scene, add, along, alongCurve, dir, ghostBall, len, mul, poly, pot, quad, rack, respot, rot, sub,
  type Pt, type SBall, type SLine, type SText,
} from '../svg/kit';
import type { BallColor } from '@/lib/learn/types';

const FR = 40;
const COLOURS = ['yellow', 'green', 'brown', 'blue', 'pink', 'black'] as const;
const colourBalls = (r = FR, skip: string[] = []): SBall[] =>
  COLOURS.filter((c) => !skip.includes(c)).map((c) => ({ c, x: SPOTS[c][0], y: SPOTS[c][1], r }));
const redBalls = (pts: Pt[], r = FR): SBall[] => pts.map(([x, y]) => ({ c: 'red' as BallColor, x, y, r }));
/** Time at which `along(pts, a0, a1, steps)` reaches pts[i]. */
const tAt = (pts: Pt[], i: number, a0: number, a1: number) => {
  let total = 0; let upto = 0;
  for (let k = 1; k < pts.length; k++) { const l = len(sub(pts[k], pts[k - 1])); total += l; if (k <= i) upto += l; }
  return a0 + (a1 - a0) * (1 - Math.sqrt(1 - upto / total));
};

/* ---------------- The table and its markings ---------------- */
export function TableLayout() {
  const reds = rack(5, FR);
  const appear = (t0: number) => [{ at: 0, o: 0, s: 1.7 }, { at: t0, o: 0, s: 1.7 }, { at: t0 + 0.08, o: 1, s: 1 }];
  const balls: SBall[] = [
    ...COLOURS.map((c, i) => ({ c, x: SPOTS[c][0], y: SPOTS[c][1], r: FR, o: 0, keys: appear(0.05 + i * 0.06) })),
    ...reds.map(([x, y], i) => ({ c: 'red' as const, x, y, r: FR, o: 0, keys: appear(0.42 + i * 0.022) })),
    { c: 'white', x: 600, y: 760, r: FR, o: 0, keys: appear(0.82) },
  ];
  const t = (x: number, y: number, s: string, extra: Partial<SText> = {}): SText => ({ x, y, t: s, s: 70, ...extra });
  return (
    <Scene id="lnk-layout" label="Top view of a snooker table with its markings and the balls in their starting positions" spec={{
      view: FULL_VIEW, dur: 4.5, once: true, balls,
      texts: [
        t(BAULK - 30, 260, 'Baulk line', { rot: -90 }), t(590, 1050, 'The D'),
        t(BAULK, SPOTS.yellow[1] + 125, 'Yellow'), t(BAULK, SPOTS.green[1] - 70, 'Green'), t(BAULK + 70, MID + 25, 'Brown', { a: 'start' }),
        t(SPOTS.blue[0], MID + 130, 'Blue'), t(SPOTS.pink[0] - 40, MID + 140, 'Pink'), t(SPOTS.black[0], MID + 140, 'Black'),
        t(2900, MID - 230, '15 reds'), t(600, 680, 'Cue ball'),
        t(-92, MID, 'Baulk cushion', { rot: -90, s: 62, c: '#F3E3C8' }), t(W + 92, MID, 'Top cushion', { rot: 90, s: 62, c: '#F3E3C8' }),
        t(170, H + 100, 'Corner pocket', { a: 'start', s: 62, c: '#F3E3C8' }), t(W / 2 + 80, H + 100, 'Middle pocket', { a: 'start', s: 62, c: '#F3E3C8' }),
        t(BAULK / 2, -80, 'Baulk', { s: 62, c: '#F3E3C8' }),
      ],
    }} />
  );
}

/** The nap of the cloth runs from the baulk end towards the black spot. */
export function Nap() {
  const rows = [300, 620, 940, 1260, 1580];
  return (
    <Scene id="lnk-nap" label="Arrows on the cloth show the nap running from the baulk end to the black end" spec={{
      view: FULL_VIEW, balls: colourBalls(),
      under: <g className="ln-flow">{rows.map((y) => <path key={y} d={`M120 ${y}H${W - 160}`} stroke="rgba(255,255,255,.5)" strokeWidth={10} strokeDasharray="60 90" markerEnd="url(#ln-ah-w)" fill="none" />)}</g>,
      texts: [{ x: W / 2, y: H + 100, t: 'Nap: baulk end → black end', s: 74, c: '#F3E3C8' }],
    }} />
  );
}

/** Clearing the colours: yellow 2 → black 7, 27 points. */
export function ColoursClearance() {
  const pockets: Record<string, Pt> = {
    yellow: POCKETS.baulkRight, green: POCKETS.baulkLeft, brown: POCKETS.baulkRight,
    blue: POCKETS.middleLeft, pink: POCKETS.topRight, black: POCKETS.topLeft,
  };
  const ghosts = COLOURS.map((c) => ghostBall(SPOTS[c], pockets[c], FR));
  const start: Pt = [430, 1380];
  const cue: SBall = { c: 'white', x: start[0], y: start[1], r: FR, keys: [] };
  const balls: SBall[] = [];
  const texts: SText[] = [];
  let prev = start;
  COLOURS.forEach((c, i) => {
    const tc = 0.1 + i * 0.135;
    const g = ghosts[i];
    // From the yellow's position to the green's, go round the brown.
    cue.keys!.push(...(i === 1 ? alongCurve(prev, [1010, MID], g, tc - 0.075, tc) : along([prev, g], tc - 0.075, tc, 3)));
    balls.push({ c, x: SPOTS[c][0], y: SPOTS[c][1], r: FR, keys: pot(SPOTS[c], pockets[c], tc, tc + 0.07) });
    const p = pockets[c];
    texts.push({ x: p[0] + (p[0] < 10 ? 200 : p[0] > W - 10 ? -200 : 0), y: p[1] + (p[1] < 10 ? 150 : -110), t: `+${i + 2}`, s: 90, c: '#FFD60A', at: [tc + 0.04, tc + 0.13] });
    prev = g;
  });
  texts.push({ x: W / 2, y: H + 100, t: '2 + 3 + 4 + 5 + 6 + 7 = 27', s: 76, c: '#F3E3C8', at: [0.86, 1] });
  return <Scene id="lnk-colours" label="The colours are potted in order: yellow, green, brown, blue, pink and black" spec={{ view: FULL_VIEW, dur: 11, balls: [...balls, cue], texts }} />;
}

/** Re-spotting: the black's own spot is covered, so it goes to the highest free spot. */
export function Respot() {
  const B = SPOTS.black; const Pk = SPOTS.pink;
  return (
    <Scene id="lnk-respot" label="The black cannot go back on its spot because a red covers it, so it is placed on the free pink spot" spec={{
      view: [2380, 420, 1280, 900], dur: 6,
      balls: [
        { c: 'red', x: B[0], y: B[1] },
        { c: 'pink', x: 2950, y: 560 },
        { c: 'red', x: 3020, y: 1120 },
        { c: 'black', x: Pk[0], y: Pk[1], o: 0, keys: [{ at: 0.45, o: 0, s: 1.6 }, { at: 0.55, o: 1, s: 1 }] },
      ],
      lines: [{ d: poly([[B[0] - 40, B[1] - 40], [B[0] + 40, B[1] + 40]]), k: 'block', w: 1.6, at: [0.15, 1] }, { d: poly([[B[0] + 40, B[1] - 40], [B[0] - 40, B[1] + 40]]), k: 'block', w: 1.6, at: [0.15, 1] }],
      texts: [
        { x: B[0], y: B[1] + 90, t: 'Black spot covered', s: 38, at: [0.15, 1] },
        { x: Pk[0], y: Pk[1] + 90, t: 'Highest free spot: pink', s: 38, c: '#FFD60A', at: [0.52, 1] },
      ],
    }} />
  );
}

/* ---------------- How a frame works ---------------- */
export function BreakOff() {
  const reds = rack(5, FR);
  const A = reds[14]; const B2 = reds[13]; const C3 = reds[9];
  const S: Pt = [BAULK - 22, MID + 172];
  const C: Pt = add(A, mul([-0.42, 0.907], 2 * FR));
  const route: Pt[] = [S, C, [W - FR, 1160], [2600, H - FR], [520, 444]];
  const a0 = 0.05; const a1 = 0.78;
  const tc = tAt(route, 1, a0, a1);
  const balls: SBall[] = [
    ...colourBalls(),
    ...redBalls(reds).map((b, i) => i === 14 ? { ...b, keys: along([A, [3140, 1010]], tc, tc + 0.14) }
      : i === 13 ? { ...b, keys: along([B2, [3075, 958]], tc + 0.01, tc + 0.1) }
      : i === 9 ? { ...b, keys: along([C3, [2986, 1032]], tc + 0.01, tc + 0.09) } : b),
    { c: 'white', x: S[0], y: S[1], r: FR, keys: along(route, a0, a1, 6) },
  ];
  return (
    <Scene id="lnk-break" label="The break-off: from the D the cue ball clips the end red of the pack, comes off the top and side cushions and returns to baulk" spec={{
      view: FULL_VIEW, dur: 8, balls,
      lines: [{ d: poly(route), k: 'cue', o: 0.55 }],
      texts: [
        { x: S[0] + 20, y: S[1] + 120, t: 'Start anywhere in the D', s: 66, at: [0, 0.3] },
        { x: 3000, y: 1350, t: 'Just clip the end red', s: 66, at: [tc - 0.04, 0.55] },
        { x: 640, y: 330, t: 'Back to baulk, behind the green', s: 66, at: [0.7, 1] },
      ],
    }} />
  );
}

/** Pot a red, then a colour; the colour comes back on its spot while reds remain. */
export function RedThenColour() {
  const P = POCKETS.topLeft; const Rd: Pt = [3300, 560]; const B = SPOTS.black;
  const Q: Pt = [2950, 820]; const G1 = ghostBall(Rd, P); const Q2: Pt = [3060, 1120]; const G2 = ghostBall(B, P);
  const v = dir(B, P); const w = dir(Q2, G2);
  let t: Pt = [-v[1], v[0]]; if (t[0] * w[0] + t[1] * w[1] < 0) t = [v[1], -v[0]];
  const Q3 = add(G2, mul(t, 240));
  return (
    <Scene id="lnk-redcolour" label="A red is potted, then the black; the black goes back on its spot" spec={{
      view: [2400, -160, 1330, 1240], dur: 9,
      balls: [
        { c: 'red', x: Rd[0], y: Rd[1], keys: pot(Rd, P, 0.14, 0.28) },
        { c: 'black', x: B[0], y: B[1], keys: [...pot(B, P, 0.52, 0.64), ...respot(B, 0.72)] },
        { c: 'red', x: 2700, y: 420 }, { c: 'red', x: 2620, y: 880 },
        { c: 'white', x: Q[0], y: Q[1], keys: [...along([Q, G1], 0.04, 0.14, 2), ...along([G1, Q2], 0.14, 0.32, 3), ...along([Q2, G2], 0.42, 0.52, 2), ...along([G2, Q3], 0.52, 0.66, 3)] },
      ],
      lines: [
        { d: poly([Q, G1, Q2]), k: 'cue', o: 0.5, arrow: false }, { d: poly([Rd, P]), k: 'obj', o: 0.5 },
        { d: poly([Q2, G2, Q3]), k: 'cue', o: 0.5, arrow: false }, { d: poly([B, P]), k: 'obj', o: 0.5 },
      ],
      texts: [
        { x: 2440, y: -82, t: '1 · Pot a red', a: 'start', s: 50, c: '#F3E3C8', at: [0, 0.38] },
        { x: 2440, y: -82, t: '2 · Then a colour', a: 'start', s: 50, c: '#F3E3C8', at: [0.38, 0.7] },
        { x: 2440, y: -82, t: '3 · The colour is re-spotted', a: 'start', s: 50, c: '#F3E3C8', at: [0.7, 1] },
        { x: 3420, y: 150, t: '+1', s: 64, c: '#FFD60A', at: [0.24, 0.4] },
        { x: 3420, y: 150, t: '+7', s: 64, c: '#FFD60A', at: [0.6, 0.74] },
      ],
    }} />
  );
}

/* ---------------- Fouls, snookers and the free ball ---------------- */
export function Snookered() {
  const cue: Pt = [700, 900]; const green: Pt = [960, 905]; const red: Pt = [1400, 910];
  const thinA: Pt = [1400, 910 - 2 * R]; const thinB: Pt = [1400, 910 + 2 * R];
  return (
    <Scene id="lnk-snookered" label="The cue ball is snookered: the green blocks every straight path to both sides of the red" spec={{
      view: [520, 700, 1060, 420], dur: 5,
      balls: [{ c: 'white', x: cue[0], y: cue[1] }, { c: 'green', x: green[0], y: green[1] }, { c: 'red', x: red[0], y: red[1] },
        { c: 'white', x: thinA[0], y: thinA[1], ghost: true }, { c: 'white', x: thinB[0], y: thinB[1], ghost: true }],
      lines: [{ d: poly([cue, thinA]), k: 'block', draw: [0.08, 0.35] }, { d: poly([cue, thinB]), k: 'block', draw: [0.35, 0.62] }],
      texts: [
        { x: 960, y: 790, t: 'Blocked', s: 34, c: '#FF6B61', at: [0.62, 1] },
        { x: 700, y: 1040, t: 'Cue ball', s: 30 }, { x: 1400, y: 1040, t: 'Red (ball on)', s: 30 },
      ],
    }} />
  );
}

export function FreeBall() {
  const brown = SPOTS.brown; const cue: Pt = [brown[0] - 2 * FR - 6, MID];
  const d = len(sub(brown, cue)); const half = Math.asin((2 * FR) / d) * 180 / Math.PI;
  const ray = (deg: number) => add(cue, mul(rot([1, 0], deg), 5000));
  return (
    <Scene id="lnk-freeball" label="After a foul the cue ball is hidden behind the brown from every red, so the referee calls a free ball and the player nominates the yellow" spec={{
      view: FULL_VIEW, dur: 6,
      under: (
        <g>
          <clipPath id="lnk-fb-clip"><rect x={0} y={0} width={W} height={H} /></clipPath>
          <path clipPath="url(#lnk-fb-clip)" d={poly([cue, ray(-half), ray(half)]) + 'Z'} fill="rgba(0,0,0,.34)" />
        </g>
      ),
      balls: [...colourBalls(), ...redBalls(rack(5, FR)), { c: 'white', x: cue[0], y: cue[1], r: FR },
        { c: 'yellow', x: SPOTS.yellow[0], y: SPOTS.yellow[1], r: FR, ring: '#FFD60A' }],
      lines: [{ d: poly([cue, ghostBall(SPOTS.yellow, add(SPOTS.yellow, [600, 900]), FR)]), k: 'aim', at: [0.4, 1] }],
      texts: [
        { x: 2200, y: 260, t: 'Every red is hidden behind the brown', s: 70, at: [0.05, 1] },
        { x: 1250, y: 1560, t: 'Free ball: the yellow now counts as a red', s: 70, c: '#FFD60A', at: [0.4, 1] },
      ],
    }} />
  );
}

export function TouchingBall() {
  const cue: Pt = [1000, 900]; const red: Pt = [1000 + 2 * R, 900]; const target: Pt = [720, 740];
  const g = ghostBall(target, add(target, [-400, -200]));
  return (
    <Scene id="lnk-touching" label="Touching ball: the cue ball rests against a red and must be played away without moving it" spec={{
      view: [600, 640, 640, 380], dur: 5,
      balls: [{ c: 'red', x: red[0], y: red[1] }, { c: 'red', x: target[0], y: target[1] }, { c: 'white', x: cue[0], y: cue[1], keys: along([cue, g], 0.15, 0.55) }],
      lines: [{ d: poly([cue, g]), k: 'cue', o: 0.6 }],
      texts: [{ x: 1030, y: 975, t: 'Touching', s: 24, c: '#FFD60A' }, { x: 900, y: 690, t: 'Play away: the touching red must not move', s: 22 }],
    }} />
  );
}

/* ---------------- Potting combinations ---------------- */
export function Plant() {
  const P = POCKETS.topLeft; const B: Pt = [3380, 230]; const GA = ghostBall(B, P);
  const back = dir(P, B); const A = add(GA, mul(rot(back, 8), 240));
  const GC = ghostBall(A, GA); const Q = add(GC, mul(rot(dir(GA, A), -6), 270));
  return (
    <Scene id="lnk-plant" label="A plant: the cue ball hits one red into another, which goes into the pocket" spec={{
      view: [2880, -160, 850, 760], dur: 5.5,
      balls: [
        { c: 'red', x: B[0], y: B[1], keys: pot(B, P, 0.36, 0.56) },
        { c: 'red', x: A[0], y: A[1], keys: along([A, GA, add(GA, mul(dir(A, GA), 20))], 0.24, 0.42) },
        { c: 'white', x: Q[0], y: Q[1], keys: [...along([Q, GC], 0.05, 0.24, 2), ...along([GC, add(GC, mul(dir(Q, GC), 40))], 0.24, 0.34, 1)] },
      ],
      lines: [{ d: poly([Q, GC]), k: 'cue', o: 0.5 }, { d: poly([A, GA]), k: 'obj', o: 0.5 }, { d: poly([B, P]), k: 'obj', o: 0.5 }],
      texts: [{ x: 2920, y: 560, t: 'Plant', a: 'start', s: 44 }],
    }} />
  );
}

export function SetShot() {
  const P = POCKETS.topLeft; const B: Pt = [3380, 230]; const A = ghostBall(B, P);
  const side = rot(dir(P, A), 48); const GC = add(A, mul(side, 2 * R)); const Q = add(GC, mul(side, 260));
  return (
    <Scene id="lnk-set" label="A set: two touching reds point at the pocket, so hitting the first sends the second in" spec={{
      view: [2880, -160, 850, 760], dur: 5.5,
      balls: [
        { c: 'red', x: B[0], y: B[1], keys: pot(B, P, 0.28, 0.5) },
        { c: 'red', x: A[0], y: A[1], keys: along([A, add(A, [-30, 40])], 0.26, 0.4) },
        { c: 'white', x: Q[0], y: Q[1], keys: along([Q, GC], 0.05, 0.26, 2) },
      ],
      lines: [{ d: poly([Q, GC]), k: 'cue', o: 0.5 }, { d: poly([B, P]), k: 'obj', o: 0.5 }],
      texts: [{ x: 2920, y: 560, t: 'Set', a: 'start', s: 44 }],
    }} />
  );
}

export function DoubleShot() {
  const r = FR; const P = POCKETS.middleLeft; const O: Pt = [W / 2 - 330, H - 210];
  const mirror: Pt = [P[0], 2 * (H - r) - P[1]];
  const t = (H - r - O[1]) / (mirror[1] - O[1]); const bounce: Pt = [O[0] + t * (mirror[0] - O[0]), H - r];
  const G = ghostBall(O, bounce, r); const Q = add(G, mul(rot(dir(bounce, O), -32), 560));
  return (
    <Scene id="lnk-double" label="A double: the red is hit into the near cushion and comes back across the table into the opposite middle pocket" spec={{
      view: FULL_VIEW, dur: 5.5,
      balls: [
        { c: 'red', x: O[0], y: O[1], r, keys: [...along([O, bounce, [P[0], 20]], 0.24, 0.62, 3), { at: 0.64, o: 0, s: 0.5 }] },
        { c: 'white', x: Q[0], y: Q[1], r, keys: [...along([Q, G], 0.05, 0.24, 2), ...along([G, add(G, mul(dir(Q, G), 90))], 0.24, 0.36, 1)] },
      ],
      lines: [{ d: poly([Q, G]), k: 'cue', o: 0.6 }, { d: poly([O, bounce, P]), k: 'obj', o: 0.75 }],
      texts: [{ x: W / 2, y: H + 100, t: 'Off the near cushion and across into the middle pocket', s: 70, c: '#F3E3C8' }],
    }} />
  );
}

export function Cannon() {
  const Q: Pt = [1650, 1100]; const A: Pt = [2100, 880]; const GA: Pt = add(A, mul(unitOf([-30, 45]), 2 * R));
  const Bc: Pt = [2460, 700]; const GB = ghostBall(Bc, add(Bc, mul(dir(GA, Bc), 100)));
  return (
    <Scene id="lnk-cannon" label="A cannon: the cue ball glances off one ball onto another" spec={{
      view: [1540, 420, 1180, 820], dur: 5.5,
      balls: [
        { c: 'blue', x: A[0], y: A[1], keys: along([A, add(A, mul(dir(GA, A), 170))], 0.22, 0.42) },
        { c: 'red', x: Bc[0], y: Bc[1], keys: along([Bc, add(Bc, mul(dir(GA, Bc), 160))], 0.42, 0.62) },
        { c: 'red', x: Bc[0] + 2 * R + 2, y: Bc[1] + 12 },
        { c: 'white', x: Q[0], y: Q[1], keys: [...along([Q, GA], 0.05, 0.22, 2), ...along([GA, GB], 0.22, 0.42, 2), ...along([GB, add(GB, [-20, 30])], 0.42, 0.5, 1)] },
      ],
      lines: [{ d: poly([Q, GA, GB]), k: 'cue', o: 0.5 }],
      texts: [{ x: 1580, y: 1200, t: 'Cannon', a: 'start', s: 48 }],
    }} />
  );
}
function unitOf(p: Pt): Pt { const l = Math.hypot(p[0], p[1]); return [p[0] / l, p[1] / l]; }

/* ---------------- Cue ball control ---------------- */
function CueFace({ x, y, r, dx = 0, dy = 0 }: { x: number; y: number; r: number; dx?: number; dy?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="url(#ln-g-white)" stroke="rgba(0,0,0,.4)" />
      <circle cx={x + dx * r} cy={y + dy * r} r={r * 0.22} fill="#4DA3FF" stroke="#fff" strokeWidth={1.5} />
    </g>
  );
}

/** Stun, screw and top on a straight pot, side by side. */
export function StunScrewTop() {
  const lanes = [
    { y: 115, name: 'Stun: the cue ball stops dead', dy: 0.25, after: 472 },
    { y: 285, name: 'Screw: it comes back towards you', dy: 0.62, after: 210 },
    { y: 455, name: 'Top: it follows the object ball', dy: -0.6, after: 770 },
  ];
  const balls: SBall[] = []; const lines: SLine[] = []; const texts: SText[] = [];
  for (const l of lanes) {
    const start: Pt = [190, l.y]; const contact: Pt = [472, l.y]; const ob: Pt = [524, l.y]; const pocket: Pt = [992, l.y];
    balls.push({ c: 'red', x: ob[0], y: ob[1], r: 26, keys: pot(ob, pocket, 0.3, 0.56) });
    balls.push({ c: 'white', x: start[0], y: start[1], r: 26, keys: [...along([start, contact], 0.08, 0.3, 2), ...(l.after === 472 ? [] : along([contact, [l.after, l.y]], l.after < 472 ? 0.31 : 0.36, 0.7, 3))] });
    lines.push({ d: poly([start, contact]), k: 'aim', o: 0.5, arrow: false });
    if (l.after !== 472) lines.push({ d: poly([contact, [l.after, l.y]]), k: l.after < 472 ? 'screw' : 'top' });
    texts.push({ x: 40, y: l.y - 52, t: l.name, a: 'start', s: 24 });
  }
  return (
    <Scene id="lnk-sst" label="Three straight pots: with stun the cue ball stops, with screw it comes back, with top it follows through" spec={{
      view: [0, 0, 1000, 545], dur: 6, table: false, balls, lines, texts,
      under: (
        <g>
          <rect x={0} y={0} width={1000} height={545} rx={22} fill="url(#ln-cloth)" />
          {lanes.map((l) => <g key={l.y}><circle cx={1000} cy={l.y} r={34} fill="url(#ln-pocket)" /><CueFace x={78} y={l.y} r={24} dy={l.dy} /></g>)}
        </g>
      ),
    }} />
  );
}

/** The 90° rule and how top and screw bend the cue ball off the tangent line. */
export function TangentLine() {
  const r = 26; const O: Pt = [560, 330]; const P: Pt = [965, 38];
  const v = dir(O, P); const G = ghostBall(O, P, r); const w = rot(v, 30); const Q = sub(G, mul(w, 400));
  let t: Pt = [-v[1], v[0]]; if (t[0] * w[0] + t[1] * w[1] < 0) t = [v[1], -v[0]];
  const stunEnd = add(G, mul(t, 330));
  const topC = add(G, mul(t, 130)); const topEnd = add(add(G, mul(t, 190)), mul(w, 260));
  const scrC = add(G, mul(t, 130)); const scrEnd = sub(add(G, mul(t, 170)), mul(w, 230));
  const sq = 22; const a = add(G, mul(t, sq)); const b = add(a, mul(v, sq)); const c = add(G, mul(v, sq));
  const copy = (ring: string, keys: ReturnType<typeof along>): SBall => ({ c: 'white', x: G[0], y: G[1], r, ring, o: 0, keys: [{ at: 0.27, o: 0 }, { at: 0.28, o: 1 }, ...keys] });
  return (
    <Scene id="lnk-tangent" label="On a cut pot a stunned cue ball leaves at 90 degrees along the tangent line; top spin bends it forward and screw bends it back" spec={{
      view: [0, 0, 1000, 660], dur: 7, table: false,
      under: <g><rect x={0} y={0} width={1000} height={660} rx={22} fill="url(#ln-cloth)" /><circle cx={985} cy={18} r={48} fill="url(#ln-pocket)" /></g>,
      balls: [
        { c: 'red', x: O[0], y: O[1], r, keys: pot(O, P, 0.27, 0.5) },
        { c: 'white', x: Q[0], y: Q[1], r, keys: [...along([Q, G], 0.04, 0.27, 2), { at: 0.28, o: 0 }] },
        copy('#6CB6FF', along([G, stunEnd], 0.28, 0.68, 3)),
        copy('#5BE584', alongCurve(G, topC, topEnd, 0.3, 0.72)),
        copy('#FF7AA2', alongCurve(G, scrC, scrEnd, 0.3, 0.72)),
      ],
      lines: [
        { d: poly([Q, G]), k: 'aim', o: 0.6 }, { d: poly([O, P]), k: 'obj', o: 0.6 },
        { d: poly([G, stunEnd]), k: 'tangent' }, { d: quad(G, topC, topEnd), k: 'top' }, { d: quad(G, scrC, scrEnd), k: 'screw' },
        { d: poly([a, b, c]), k: 'solid', w: 0.8, arrow: false },
      ],
      texts: [
        { x: stunEnd[0] + 22, y: stunEnd[1] - 6, t: 'Stun: 90°', s: 26, c: '#6CB6FF', a: 'start' },
        { x: topEnd[0] - 20, y: topEnd[1] + 50, t: 'Top: bends forward', s: 26, c: '#5BE584' },
        { x: scrEnd[0] - 30, y: scrEnd[1] + 50, t: 'Screw: bends back', s: 26, c: '#FF7AA2' },
        { x: 720, y: 140, t: 'Pot line', s: 24, c: '#FFD60A' },
      ],
    }} />
  );
}

/** Side spin off a cushion: running side widens the angle, check side narrows it. */
export function SideOffCushion() {
  const r = 24; const S: Pt = [130, 520]; const K: Pt = [450, 52 + r];
  const natural: Pt = [770, 520]; const running: Pt = [930, 400]; const check: Pt = [600, 540];
  const copy = (ring: string, end: Pt): SBall => ({ c: 'white', x: K[0], y: K[1], r, ring, o: 0, keys: [{ at: 0.3, o: 0 }, { at: 0.31, o: 1 }, ...along([K, end], 0.31, 0.72, 3)] });
  return (
    <Scene id="lnk-sidecushion" label="Off a cushion, no side gives equal angles in and out, running side makes the angle wider, check side makes it narrower" spec={{
      view: [0, 0, 1000, 600], dur: 6.5, table: false,
      under: <g><rect x={0} y={0} width={1000} height={600} rx={22} fill="url(#ln-cloth)" /><rect x={0} y={0} width={1000} height={52} rx={18} fill="#0A4A2A" /></g>,
      balls: [{ c: 'white', x: S[0], y: S[1], r, keys: [...along([S, K], 0.05, 0.3, 2), { at: 0.31, o: 0 }] }, copy('#FFFFFF', natural), copy('#5BE584', running), copy('#FF7AA2', check)],
      lines: [{ d: poly([S, K]), k: 'aim', o: 0.7 }, { d: poly([K, natural]), k: 'cue' }, { d: poly([K, running]), k: 'good' }, { d: poly([K, check]), k: 'screw' }],
      texts: [
        { x: natural[0], y: 584, t: 'No side: angle in = angle out', s: 24 },
        { x: 975, y: running[1] + 58, t: 'Running side: wider', s: 24, c: '#5BE584', a: 'end' },
        { x: check[0] - 34, y: check[1] + 8, t: 'Check side: narrower', s: 24, c: '#FF7AA2', a: 'end' },
      ],
    }} />
  );
}

/** Squirt pushes the cue ball away from the side used; swerve bends it back. */
export function SquirtSwerve() {
  const r = 24; const S: Pt = [90, 200]; const T: Pt = [930, 200]; const G: Pt = [T[0] - 2 * r, 200];
  const c: Pt = [470, 96]; const end: Pt = [G[0], 186];
  return (
    <Scene id="lnk-squirt" label="With right-hand side the cue ball first pushes off to the left, then swerves back to the right" spec={{
      view: [0, 0, 1000, 380], dur: 6, table: false,
      under: <g><rect x={0} y={0} width={1000} height={380} rx={22} fill="url(#ln-cloth)" /><CueFace x={50} y={330} r={26} dx={0.5} /></g>,
      balls: [{ c: 'red', x: T[0], y: T[1], r }, { c: 'white', x: S[0], y: S[1], r, keys: alongCurve(S, c, end, 0.06, 0.62) }],
      lines: [{ d: poly([S, G]), k: 'aim', o: 0.7 }, { d: quad(S, c, end), k: 'good' }],
      texts: [
        { x: 230, y: 92, t: 'Squirt: pushes left first', s: 24, c: '#5BE584' },
        { x: 720, y: 92, t: 'Swerve: curves back right', s: 24, c: '#5BE584' },
        { x: 500, y: 300, t: 'Where you aimed', s: 22 }, { x: 96, y: 336, t: 'Right-hand side', a: 'start', s: 22 },
      ],
    }} />
  );
}

/* ---------------- Positional play ---------------- */
export function RightSideOfBall() {
  const B = SPOTS.black; const P = POCKETS.topLeft; const v = dir(B, P);
  const at = (deg: number) => sub(B, mul(rot(v, deg), 300));
  const good = at(-25); const straight = at(0); const wrong = at(25);
  const next: Pt = [2800, 560];
  const G = ghostBall(B, P);
  const goodEnd = add(G, mul(unitOf(sub(next, G)), len(sub(next, G)) - 2 * R - 40));
  const zone = (p: Pt, c: string) => <circle cx={p[0]} cy={p[1]} r={120} fill={c} fillOpacity={0.2} stroke={c} strokeOpacity={0.7} strokeWidth={5} strokeDasharray="18 12" />;
  return (
    <Scene id="lnk-rightside" label="Three places to leave the cue ball for the black: on the right side the cue ball can come straight back towards the next red" spec={{
      view: [2560, -170, 1170, 1520], dur: 7,
      under: <g>{zone(good, '#5BE584')}{zone(straight, '#FFD60A')}{zone(wrong, '#FF6B61')}</g>,
      balls: [
        { c: 'red', x: next[0], y: next[1] },
        { c: 'black', x: B[0], y: B[1], keys: [...pot(B, P, 0.3, 0.46), ...respot(B, 0.85)] },
        { c: 'white', x: good[0], y: good[1], keys: [...along([good, G], 0.1, 0.3, 2), ...along([G, goodEnd], 0.3, 0.7, 3)] },
      ],
      lines: [{ d: poly([straight, B]), k: 'aim', o: 0.35, arrow: false }, { d: poly([B, P]), k: 'obj', o: 0.5 }, { d: poly([G, goodEnd]), k: 'good', o: 0.7 }],
      texts: [
        { x: good[0] + 140, y: good[1] + 14, t: 'Right side', s: 40, c: '#5BE584', a: 'start' },
        { x: straight[0] - 175, y: straight[1] + 10, t: 'Dead straight', s: 40, c: '#FFD60A', a: 'end' },
        { x: wrong[0] - 20, y: wrong[1] + 175, t: 'Wrong side', s: 40, c: '#FF6B61' },
        { x: next[0], y: next[1] - 70, t: 'Next red', s: 36 },
      ],
    }} />
  );
}

/** Pot the black and let the cue ball open the reds. */
export function SplitPack() {
  const B = SPOTS.black; const P = POCKETS.topLeft; const v = dir(B, P);
  const Q = sub(B, mul(rot(v, 20), 350)); const G = ghostBall(B, P);
  const cushion: Pt = [W - R, 900]; const into: Pt = [2945, 866];
  const reds = rack(5, R);
  const spread: Record<number, Pt> = { 10: [2860, 700], 11: [2990, 760], 12: [3010, 900], 13: [2990, 1010], 14: [2880, 1080], 6: [2830, 790], 8: [2850, 960] };
  return (
    <Scene id="lnk-split" label="The black is potted and the cue ball comes off the top cushion into the reds, opening them up" spec={{
      view: [2420, 300, 1300, 1080], dur: 8,
      balls: [
        ...reds.map(([x, y], i): SBall => ({ c: 'red', x, y, keys: spread[i] ? along([[x, y], spread[i]], 0.52, 0.7, 2) : undefined })),
        { c: 'pink', x: SPOTS.pink[0], y: SPOTS.pink[1] },
        { c: 'black', x: B[0], y: B[1], keys: [...pot(B, P, 0.22, 0.4), ...respot(B, 0.8)] },
        { c: 'white', x: Q[0], y: Q[1], keys: [...along([Q, G], 0.05, 0.22, 2), ...alongCurve(G, [3420, 990], cushion, 0.22, 0.38, 6).map((k) => ({ ...k, e: 'linear' })), ...along([cushion, into], 0.38, 0.52, 3)] },
      ],
      lines: [{ d: poly([Q, G]), k: 'aim', o: 0.6 }, { d: quad(G, [3420, 990], cushion), k: 'top', arrow: false }, { d: poly([cushion, into]), k: 'top' }],
      texts: [
        { x: 3080, y: 1330, t: 'Pot the black with top…', s: 38, at: [0.02, 0.45] },
        { x: 3080, y: 1330, t: '…and let the cue ball split the reds', s: 38, c: '#5BE584', at: [0.45, 1] },
      ],
    }} />
  );
}

/* ---------------- Safety ---------------- */
export function ThinSafety() {
  const reds = rack(5, FR); const A = reds[14];
  const S: Pt = [600, 1240]; const C: Pt = add(A, mul([-0.42, 0.907], 2 * FR));
  const route: Pt[] = [S, C, [W - FR, 1160], [2300, H - FR], [FR + 4, 677]];
  const tc = tAt(route, 1, 0.05, 0.8);
  return (
    <Scene id="lnk-safety" label="A safety: the cue ball thinly clips the end red and returns to the baulk cushion while the red goes back towards the pack" spec={{
      view: FULL_VIEW, dur: 8,
      balls: [
        ...colourBalls(),
        ...redBalls(reds).map((b, i) => i === 14 ? { ...b, keys: along([A, [W - FR, 1060], [3200, 1040]], tc, tc + 0.22, 3) } : b),
        { c: 'white', x: S[0], y: S[1], r: FR, keys: along(route, 0.05, 0.8, 6) },
      ],
      lines: [{ d: poly(route), k: 'cue', o: 0.5 }],
      texts: [
        { x: 2950, y: 1360, t: 'Thin contact', s: 66, at: [tc - 0.05, 0.6] },
        { x: 640, y: 560, t: 'Cue ball tight on the baulk cushion', s: 66, a: 'start', at: [0.72, 1] },
      ],
    }} />
  );
}

export function LaySnooker() {
  const brown = SPOTS.brown; const end: Pt = [brown[0] - 2 * FR - 8, MID + 6];
  const reds = rack(5, FR);
  return (
    <Scene id="lnk-laysnooker" label="Laying a snooker: the cue ball comes to rest behind the brown so the opponent cannot see a red" spec={{
      view: FULL_VIEW, dur: 7,
      balls: [...colourBalls(), ...redBalls(reds), { c: 'white', x: 1500, y: 1380, r: FR, keys: alongCurve([1500, 1380], [1000, 1250], end, 0.06, 0.55) }],
      lines: [
        { d: poly([end, reds[0]]), k: 'block', at: [0.58, 1] }, { d: poly([end, reds[10]]), k: 'block', at: [0.62, 1] }, { d: poly([end, reds[14]]), k: 'block', at: [0.66, 1] },
      ],
      texts: [{ x: 1400, y: 300, t: 'Hidden behind the brown: your opponent is snookered', s: 66, at: [0.6, 1] }],
    }} />
  );
}

export function EscapeMirror() {
  const r = 40; const C0: Pt = [2050, 620]; const T: Pt = [3050, 480]; const blocker: Pt = [2550, 550];
  const mirror: Pt = [T[0], 2 * r - T[1]];
  const t = (r - C0[1]) / (mirror[1] - C0[1]); const Bp: Pt = [C0[0] + t * (mirror[0] - C0[0]), r];
  const G = ghostBall(T, add(T, mul(dir(Bp, T), 100)), r);
  return (
    <Scene id="lnk-mirror" label="Escaping a snooker off one cushion: aim at the mirror image of the red on the other side of the cushion" spec={{
      view: [1880, -580, 1640, 1330], dur: 7,
      balls: [
        { c: 'blue', x: blocker[0], y: blocker[1], r },
        { c: 'red', x: T[0], y: T[1], r, keys: along([T, add(T, mul(dir(Bp, T), 160))], 0.66, 0.8) },
        { c: 'red', x: mirror[0], y: mirror[1], r, ghost: true },
        { c: 'white', x: C0[0], y: C0[1], r, keys: along([C0, Bp, G], 0.1, 0.66, 4) },
      ],
      lines: [
        { d: poly([C0, mirror]), k: 'aim', o: 0.8 }, { d: poly([C0, Bp, G]), k: 'cue' },
        { d: poly([C0, T]), k: 'block', arrow: false, o: 0.7 },
      ],
      texts: [
        { x: mirror[0] - 20, y: mirror[1] - 75, t: 'Aim at the red’s mirror image', s: 46, c: '#FFD60A' },
        { x: blocker[0], y: blocker[1] + 110, t: 'Snookered by the blue', s: 44 },
      ],
    }} />
  );
}

/* ---------------- Practice routines ---------------- */
export function LineUp() {
  const xs: number[] = [];
  for (let x = 1872; xs.length < 15 && x < W - 60; x += 86) {
    if ([SPOTS.pink[0], SPOTS.black[0]].some((s) => Math.abs(x - s) < 86)) continue;
    xs.push(x);
  }
  return (
    <Scene id="lnk-lineup" label="The line-up: fifteen reds in a straight line up the middle of the table, with the colours on their spots" spec={{
      view: FULL_VIEW, balls: [...colourBalls(), ...xs.map((x): SBall => ({ c: 'red', x, y: MID, r: FR })), { c: 'white', x: 1500, y: 1150, r: FR, ring: '#FFFFFF' }],
      texts: [{ x: W / 2, y: H + 100, t: 'Pot a red, then a colour, until the table is clear', s: 70, c: '#F3E3C8' }],
    }} />
  );
}

export function BlackClock() {
  const B = SPOTS.black;
  const spots = [115, 140, 165, 190, 215, 240].map((deg, i) => ({ n: i + 1, p: add(B, mul(rot([1, 0], deg), 300 + (i % 2) * 90)) }));
  return (
    <Scene id="lnk-clock" label="The black-ball clock: pot the black from each numbered position around its spot" spec={{
      view: [2660, 250, 1050, 1280], dur: 7,
      balls: [{ c: 'black', x: B[0], y: B[1] }, ...spots.map((s): SBall => ({ c: 'white', x: s.p[0], y: s.p[1], text: String(s.n), ring: s.n === 1 ? '#FFD60A' : undefined }))],
      lines: spots.map((s) => ({ d: poly([s.p, B]), k: 'aim' as const, o: 0.35, arrow: false })),
      texts: [{ x: 3150, y: 1480, t: 'Pot the black from 1, then 2, 3…', s: 42 }],
    }} />
  );
}

export function StraightCueing() {
  const S = SPOTS.brown; const far: Pt = [W - FR, MID];
  return (
    <Scene id="lnk-straight" label="Straight cueing: play the cue ball from the brown spot over the blue, pink and black spots to the top cushion and straight back" spec={{
      view: FULL_VIEW, dur: 7,
      balls: [{ c: 'white', x: S[0], y: S[1], r: FR, keys: [...along([S, far], 0.06, 0.45, 4).map((k) => ({ ...k, e: 'linear' })), ...along([far, S], 0.45, 0.92, 4)] }],
      lines: [{ d: poly([S, far]), k: 'aim', o: 0.6, arrow: false }],
      under: <g>{[SPOTS.blue, SPOTS.pink, SPOTS.black].map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={30} fill="none" stroke="#FFD60A" strokeWidth={8} />)}</g>,
      texts: [{ x: W / 2, y: H + 100, t: 'Over the spots and straight back to your tip', s: 70, c: '#F3E3C8' }],
    }} />
  );
}

export function LongPot() {
  const O = SPOTS.blue; const P = POCKETS.topLeft; const v = dir(O, P);
  const cue = (deg: number) => sub(O, mul(rot(v, deg), 760));
  const Q = cue(0); const G = ghostBall(O, P, FR);
  return (
    <Scene id="lnk-longpot" label="Long-pot practice: blue into the top corner, starting straight and then from wider angles" spec={{
      view: FULL_VIEW, dur: 6,
      balls: [
        { c: 'blue', x: O[0], y: O[1], r: FR, keys: [...pot(O, P, 0.25, 0.55), ...respot(O, 0.85)] },
        { c: 'white', x: cue(-16)[0], y: cue(-16)[1], r: FR, ghost: true }, { c: 'white', x: cue(16)[0], y: cue(16)[1], r: FR, ghost: true },
        { c: 'white', x: Q[0], y: Q[1], r: FR, keys: [...along([Q, G], 0.05, 0.25, 2), ...along([G, add(G, mul(v, 40))], 0.25, 0.35, 1)] },
      ],
      lines: [{ d: poly([Q, G]), k: 'aim', o: 0.6 }, { d: poly([O, P]), k: 'obj', o: 0.6 }],
      texts: [{ x: W / 2, y: H + 100, t: 'Start straight, then move the cue ball to add angle', s: 70, c: '#F3E3C8' }],
    }} />
  );
}


/** Contact point and ghost ball on a cut: aim the cue ball's centre at the ghost ball's centre. */
export function ContactPoint() {
  const r = 34; const O: Pt = [600, 300]; const P: Pt = [975, 40];
  const v = dir(O, P); const G = ghostBall(O, P, r); const C = sub(O, mul(v, r));
  const Q = sub(G, mul(rot(v, 34), 480));
  return (
    <Scene id="lnk-contact" label="The contact point is the spot on the object ball facing directly away from the pocket; the ghost ball is where the cue ball must be at impact" spec={{
      view: [0, 0, 1000, 600], dur: 6, table: false,
      under: <g><rect x={0} y={0} width={1000} height={600} rx={22} fill="url(#ln-cloth)" /><circle cx={985} cy={22} r={52} fill="url(#ln-pocket)" /></g>,
      balls: [
        { c: 'white', x: G[0], y: G[1], r, ghost: true },
        { c: 'red', x: O[0], y: O[1], r, keys: pot(O, P, 0.42, 0.66) },
        { c: 'white', x: Q[0], y: Q[1], r, keys: [...along([Q, G], 0.1, 0.42, 2), ...along([G, add(G, mul(rot(v, 90), 120))], 0.42, 0.62, 1)] },
      ],
      lines: [
        { d: poly([sub(O, mul(v, 140)), P]), k: 'obj', o: 0.75 },
        { d: poly([Q, G]), k: 'aim', o: 0.85 },
      ],
      over: <g><circle cx={C[0]} cy={C[1]} r={7} fill="#FFD60A" stroke="#111" strokeWidth={2} className="ln-pulse" /></g>,
      texts: [
        { x: C[0] + 56, y: C[1] + 74, t: 'Contact point', s: 26, c: '#FFD60A', a: 'start' },
        { x: G[0] - 60, y: G[1] - 30, t: 'Ghost ball', s: 26, a: 'end' },
        { x: 760, y: 240, t: 'Line to the pocket', s: 24, c: '#FFD60A', a: 'start' },
        { x: Q[0] + 30, y: Q[1] + 60, t: 'Aim the cue ball here, at the ghost', s: 24, a: 'start' },
      ],
    }} />
  );
}
