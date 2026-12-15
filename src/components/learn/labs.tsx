'use client';
/**
 * Hands-on labs: aim a cut, put spin on the cue ball, build a break, and work out snookers.
 * The physics is simplified on purpose (equal-mass collisions, a rough spin model) so the
 * pictures stay readable; the directions and rules they teach are the real ones.
 */
import { useEffect, useId, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import type { BallColor } from '@/lib/learn/types';

type Pt = [number, number];
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const mul = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
const norm = (a: Pt): Pt => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
const rot = (a: Pt, deg: number): Pt => { const r = (deg * Math.PI) / 180; return [a[0] * Math.cos(r) - a[1] * Math.sin(r), a[0] * Math.sin(r) + a[1] * Math.cos(r)]; };
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const easeOut = (t: number) => 1 - (1 - t) ** 2;
const pts = (p: Pt[]) => p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');

type Strings = Record<string, string>;
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Runs t from 0 to 1 over `ms`, or jumps straight to 1 for reduced motion. */
function useTween(ms: number) {
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const raf = useRef(0);
  const start = () => {
    cancelAnimationFrame(raf.current);
    if (reducedMotion()) { setT(1); setRunning(false); return; }
    const t0 = performance.now();
    setRunning(true);
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      setT(k);
      if (k < 1) raf.current = requestAnimationFrame(tick); else setRunning(false);
    };
    raf.current = requestAnimationFrame(tick);
  };
  const reset = () => { cancelAnimationFrame(raf.current); setT(0); setRunning(false); };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return { t, running, start, reset };
}

function Ball({ c, p, r, o = 1, ring }: { c: BallColor; p: Pt; r: number; o?: number; ring?: string }) {
  return (
    <g opacity={o}>
      {ring && <circle cx={p[0]} cy={p[1]} r={r * 1.5} fill="none" stroke={ring} strokeWidth={3} className="ln-pulse" />}
      <circle cx={p[0]} cy={p[1]} r={r} fill={`url(#ln-g-${c})`} stroke="rgba(0,0,0,.45)" strokeWidth={1.2} />
    </g>
  );
}
const Cloth = ({ w, h }: { w: number; h: number }) => (
  <g><rect x={0} y={0} width={w} height={h} rx={22} fill="url(#ln-wood)" /><rect x={14} y={14} width={w - 28} height={h - 28} rx={10} fill="url(#ln-cloth)" /></g>
);

/* ======================= Aim lab ======================= */
const AIM_DEFAULT: Strings = {
  cut: 'Cut angle', presets: 'Try a ball fraction', play: 'Play the shot', again: 'Play again',
  full: 'Full', threeQ: '¾', half: '½', quarter: '¼', thin: 'Thin',
  ghost: 'Ghost ball', contact: 'Contact point', potLine: 'Pot line', tangent: '90° line',
  view: 'What you see from behind the cue ball',
  fraction: 'about {f} ball', fracFull: 'a full', fracThreeQ: 'a ¾', fracHalf: 'a ½', fracQuarter: 'a ¼', fracThin: 'a very thin',
  speedObj: 'Object ball gets {n}% of the speed', speedCue: 'Cue ball keeps {n}%',
  tipThin: 'Thin cuts pass on little speed: hit firmer and expect the cue ball to travel further.',
  tipFull: 'Straight on, the cue ball stops (with stun) and the object ball takes all the speed.',
  tipMid: 'Notice the contact point and ghost ball never move: only the cue ball does. Find them first, then aim at the ghost.',
};

export function AimLab({ s }: { s?: Strings }) {
  const T = { ...AIM_DEFAULT, ...s };
  const uid = useId();
  const [deg, setDeg] = useState(30);
  const { t, running, start, reset } = useTween(1900);
  const r = 28;
  const O: Pt = [640, 300]; const P: Pt = [968, 300]; const v: Pt = [1, 0];
  const G = sub(O, mul(v, 2 * r)); const C = sub(O, mul(v, r));
  const w = rot(v, deg); const Q = sub(G, mul(w, 260));
  const sin = Math.sin((deg * Math.PI) / 180); const cos = Math.cos((deg * Math.PI) / 180);
  const tan: Pt = [0, Math.sign(deg) || 1];
  const tanEnd = add(G, mul(tan, 250 * Math.abs(sin)));
  const f = 1 - Math.abs(sin);
  const frac = f > 0.88 ? T.fracFull : f > 0.62 ? T.fracThreeQ : f > 0.38 ? T.fracHalf : f > 0.15 ? T.fracQuarter : T.fracThin;
  const set = (d: number) => { setDeg(Math.max(-80, Math.min(80, Math.round(d * 10) / 10))); reset(); };

  // animation: cue ball to the ghost ball, then both balls part
  const k1 = Math.min(1, t / 0.42); const k2 = Math.max(0, (t - 0.42) / 0.58);
  const cueP = t < 0.42 ? lerp(Q, G, k1) : lerp(G, tanEnd, easeOut(k2));
  const objP = lerp(O, P, Math.min(1, easeOut(k2) * 1.05));
  const objO = k2 > 0.9 ? Math.max(0, 1 - (k2 - 0.9) * 10) : 1;
  const arcR = 78;
  const arcEnd = add(G, mul(w, arcR));
  // inset
  const iR = 46; const ic: Pt = [150, 112];
  const presets: [string, number][] = [[T.full, 0], [T.threeQ, 14.5], [T.half, 30], [T.quarter, 48.6], [T.thin, 72]];

  return (
    <div className="ln-lab">
      <svg className="ln-svg" viewBox="0 0 1000 600" role="img" aria-label={`${T.cut} ${Math.abs(deg)}°, ${fill(T.fraction, { f: frac })}`}>
        <Cloth w={1000} h={600} />
        <circle cx={984} cy={300} r={42} fill="url(#ln-pocket)" />
        <line x1={O[0]} y1={O[1]} x2={P[0] - 30} y2={P[1]} stroke="#FFD60A" strokeWidth={3.5} strokeDasharray="12 8" markerEnd="url(#ln-ah-y)" />
        <line x1={Q[0]} y1={Q[1]} x2={G[0]} y2={G[1]} stroke="#fff" strokeOpacity={0.8} strokeWidth={3.5} strokeDasharray="1 9" strokeLinecap="round" />
        {Math.abs(deg) > 1 && <line x1={G[0]} y1={G[1]} x2={tanEnd[0]} y2={tanEnd[1]} stroke="#6CB6FF" strokeWidth={3.5} strokeDasharray="12 8" markerEnd="url(#ln-ah-b)" />}
        {Math.abs(deg) > 2 && (
          <path d={`M${G[0] + arcR} ${G[1]}A${arcR} ${arcR} 0 0 ${deg > 0 ? 1 : 0} ${arcEnd[0]} ${arcEnd[1]}`} fill="none" stroke="#fff" strokeOpacity={0.6} strokeWidth={2.5} />
        )}
        <circle cx={G[0]} cy={G[1]} r={r} fill="rgba(255,255,255,.07)" stroke="#fff" strokeOpacity={0.85} strokeWidth={2.5} strokeDasharray="7 5" />
        <Ball c="red" p={objP} r={r} o={objO} />
        <circle cx={C[0]} cy={C[1]} r={6} fill="#FFD60A" stroke="#111" strokeWidth={2} />
        <Ball c="white" p={cueP} r={r} />
        <g fontSize={22} fontWeight={650} stroke="rgba(0,0,0,.6)" strokeWidth={4.5} paintOrder="stroke" strokeLinejoin="round">
          <text x={G[0] - 12} y={G[1] - (deg >= 0 ? 44 : -62)} textAnchor="end" fill="#fff">{T.ghost}</text>
          <text x={C[0] + 14} y={C[1] + (deg >= 0 ? -42 : 58)} fill="#FFD60A">{T.contact}</text>
          <text x={820} y={286} textAnchor="middle" fill="#FFD60A">{T.potLine}</text>
          {Math.abs(deg) > 8 && <text x={tanEnd[0] + 16} y={tanEnd[1] + (deg > 0 ? -6 : 18)} fill="#6CB6FF">{T.tangent}</text>}
          <text x={G[0] + arcR + 12} y={G[1] + (deg >= 0 ? 34 : -18)} fill="#fff" fontSize={26}>{Math.abs(deg).toFixed(Math.abs(deg) % 1 ? 1 : 0)}°</text>
        </g>
        {/* what the player sees */}
        <g>
          <rect x={30} y={30} width={240} height={190} rx={16} fill="rgba(0,0,0,.45)" stroke="rgba(255,255,255,.25)" />
          <text x={150} y={58} textAnchor="middle" fontSize={15} fill="#fff" fontWeight={600}>{T.view}</text>
          <Ball c="red" p={ic} r={iR} />
          <circle cx={ic[0] + 2 * iR * sin} cy={ic[1]} r={iR} fill="#fff" fillOpacity={0.45} stroke="#fff" strokeWidth={2} />
          <line x1={ic[0] + 2 * iR * sin} y1={ic[1] - iR - 8} x2={ic[0] + 2 * iR * sin} y2={ic[1] + iR + 8} stroke="#fff" strokeDasharray="3 4" strokeWidth={1.5} />
          <text x={150} y={204} textAnchor="middle" fontSize={17} fill="#FFD60A" fontWeight={700}>{fill(T.fraction, { f: frac })}</text>
        </g>
      </svg>
      <div className="ln-lab-panel">
        <div className="ln-range">
          <label htmlFor={`${uid}-a`}>{T.cut}</label>
          <input id={`${uid}-a`} type="range" min={-80} max={80} step={0.5} value={deg} onChange={(e) => set(Number(e.target.value))} aria-valuetext={`${Math.abs(deg)}°`} />
          <output htmlFor={`${uid}-a`}>{Math.abs(deg).toFixed(Math.abs(deg) % 1 ? 1 : 0)}°</output>
        </div>
        <div className="ln-presets" role="group" aria-label={T.presets}>
          {presets.map(([n, d]) => (
            <button key={n} type="button" className="ln-pill" aria-pressed={Math.abs(Math.abs(deg) - d) < 0.3} onClick={() => set(deg < 0 ? -d : d)}>{n}</button>
          ))}
        </div>
        <div className="ln-bars">
          <div><span>{fill(T.speedObj, { n: Math.round(cos * 100) })}</span><i style={{ width: `${cos * 100}%`, background: 'var(--ball-yellow)' }} /></div>
          <div><span>{fill(T.speedCue, { n: Math.round(Math.abs(sin) * 100) })}</span><i style={{ width: `${Math.abs(sin) * 100}%`, background: 'var(--ball-blue)' }} /></div>
        </div>
        <p className="ln-lab-note">{Math.abs(deg) < 3 ? T.tipFull : Math.abs(deg) > 55 ? T.tipThin : T.tipMid}</p>
        <button type="button" className="btn btn-primary" onClick={start} disabled={running}>{t >= 1 ? T.again : T.play}</button>
      </div>
    </div>
  );
}

/* ======================= Spin lab ======================= */
const SPIN_DEFAULT: Strings = {
  where: 'Where the tip hits the cue ball', zone: 'Drag the blue dot. Stay inside the dashed green circle: the outer ring risks a miscue.', height: 'Top or bottom', side: 'Left or right side', power: 'Power',
  straight: 'Straight pot', cut: 'Cut pot', play: 'Play the shot', again: 'Play again',
  top: 'Top spin: the cue ball follows through', centre: 'Centre ball: a natural roll forward', stun: 'Stun: on a straight pot the cue ball stops dead',
  stunCut: 'Stun: the cue ball leaves at 90° to the pot line', screw: 'Screw: the cue ball comes back', left: ' with left side', right: ' with right side',
  miscue: 'Too far from the centre: you risk a miscue. Stay inside the green circle.',
  sideTip: 'Side changes the angle off a cushion. It also pushes the cue ball slightly off line (squirt), so only use it when you need it.',
  inOff: 'In-off! The cue ball follows the red into the pocket: a foul. Try less top or some stun.',
  hTop: 'Top', hBottom: 'Bottom', sLeft: 'Left', sRight: 'Right', centreWord: 'Centre',
};

const SB = { x0: 36, y0: 36, x1: 964, y1: 524 };
const SPOCKETS: Pt[] = [[24, 24], [500, 18], [976, 24], [24, 536], [500, 542], [976, 536]];

function spinPath(mode: 'straight' | 'cut', dx: number, dy: number, power: number) {
  const r = 18; const O: Pt = [720, 190]; const P: Pt = [976, 24];
  const v = norm(sub(P, O)); const G = sub(O, mul(v, 2 * r));
  const th = mode === 'cut' ? 35 : 0;
  const w = rot(v, th); const Q = sub(G, mul(w, 320));
  const sin = Math.sin((th * Math.PI) / 180); const cos = Math.cos((th * Math.PI) / 180);
  let tan: Pt = [-v[1], v[0]]; if (dot(tan, w) < 0) tan = [v[1], -v[0]];
  const k = (0.15 - dy) * 1.6;               // + follows the object ball, − comes back
  const dFinal = norm(add(mul(tan, sin), mul(v, cos * k)));
  const d0 = sin > 0.05 ? tan : dFinal;
  const L = power * 160 * (sin + Math.abs(k) * cos);
  const path: Pt[] = [G];
  let pos = G; let d = d0; let bounced = false; let side = dx; let inOff = false;
  const N = 160; const step = L / N;
  for (let i = 1; i <= N && L > 1; i++) {
    if (!bounced) d = norm(lerp(d0, dFinal, Math.min(1, (i / N) / 0.3)));
    let np = add(pos, mul(d, step));
    const hitX = np[0] < SB.x0 + r || np[0] > SB.x1 - r; const hitY = np[1] < SB.y0 + r || np[1] > SB.y1 - r;
    if (hitX || hitY) {
      const right: Pt = [-d[1], d[0]];
      const u: Pt = hitX ? [0, 1] : [1, 0];
      d = hitX ? [-d[0], d[1]] : [d[0], -d[1]];
      d = norm(add(d, mul(u, dot(right, u) * side * 0.6)));
      side *= 0.5; bounced = true;
      np = add(pos, mul(d, step));
    }
    pos = np; path.push(pos);
    if (SPOCKETS.some((p) => Math.hypot(p[0] - pos[0], p[1] - pos[1]) < 30)) { inOff = true; break; }
  }
  return { r, O, P, G, Q, path, inOff, k };
}

export function SpinLab({ s }: { s?: Strings }) {
  const T = { ...SPIN_DEFAULT, ...s };
  const uid = useId();
  const [dx, setDx] = useState(0);
  const [dy, setDy] = useState(0.5);
  const [power, setPower] = useState(3);
  const [mode, setMode] = useState<'straight' | 'cut'>('straight');
  const { t, running, start, reset } = useTween(2600);
  const face = useRef<SVGSVGElement>(null);
  const drag = useRef(false);
  const MAXR = 0.8;
  const setTip = (x: number, y: number) => {
    const l = Math.hypot(x, y); const k = l > MAXR ? MAXR / l : 1;
    setDx(Math.round(x * k * 100) / 100); setDy(Math.round(y * k * 100) / 100); reset();
  };
  const fromPointer = (e: RPointerEvent<SVGSVGElement>) => {
    const b = face.current!.getBoundingClientRect();
    setTip(((e.clientX - b.left) / b.width) * 300 / 120 - 1.25, ((e.clientY - b.top) / b.height) * 300 / 120 - 1.25);
  };
  const { r, O, P, G, Q, path, inOff, k } = spinPath(mode, dx, dy, power);
  const miscue = Math.hypot(dx, dy) > 0.6;
  const kind = dy < -0.28 ? 'top' : dy < 0.06 ? 'centre' : dy < 0.3 ? 'stun' : 'screw';
  const colour = kind === 'top' ? '#5BE584' : kind === 'screw' ? '#FF7AA2' : kind === 'stun' ? '#6CB6FF' : '#FFFFFF';
  const sideWord = dx < -0.12 ? T.left : dx > 0.12 ? T.right : '';
  const name = (kind === 'stun' && mode === 'cut' ? T.stunCut : T[kind]) + sideWord;

  // animation along approach, then the object ball and the cue ball's path
  const k1 = Math.min(1, t / 0.3); const k2 = Math.max(0, (t - 0.3) / 0.7);
  const along = (p: Pt[], f: number): Pt => {
    if (p.length < 2) return p[0];
    const i = Math.min(p.length - 2, Math.floor(f * (p.length - 1)));
    return lerp(p[i], p[i + 1], f * (p.length - 1) - i);
  };
  const cueP = t < 0.3 ? lerp(Q, G, k1) : along(path, easeOut(k2));
  const objP = lerp(O, P, Math.min(1, easeOut(k2) * 1.1));
  const objO = k2 > 0.85 ? Math.max(0, 1 - (k2 - 0.85) * 7) : 1;
  const last = path[path.length - 1];
  const tipLabel = `${dy < -0.1 ? T.hTop : dy > 0.1 ? T.hBottom : T.centreWord}${Math.abs(dx) > 0.1 ? `, ${dx < 0 ? T.sLeft : T.sRight}` : ''}`;

  return (
    <div className="ln-lab ln-lab-spin">
      <div className="ln-spin-face">
        <p className="ln-lab-label">{T.where}</p>
        <svg ref={face} viewBox="0 0 300 300" className="ln-face" role="img" aria-label={`${T.where}: ${tipLabel}`}
          onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); fromPointer(e); }}
          onPointerMove={(e) => { if (drag.current) fromPointer(e); }}
          onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
          <circle cx={150} cy={150} r={120} fill="url(#ln-g-white)" />
          <path d="M30 150a120 120 0 1 0 240 0a120 120 0 1 0 -240 0ZM78 150a72 72 0 1 1 144 0a72 72 0 1 1 -144 0Z" fill="#FF453A" fillOpacity={0.13} fillRule="evenodd" />
          <circle cx={150} cy={150} r={72} fill="none" stroke="#30D158" strokeOpacity={0.7} strokeWidth={2} strokeDasharray="6 5" />
          <line x1={30} y1={150} x2={270} y2={150} stroke="rgba(0,0,0,.18)" /><line x1={150} y1={30} x2={150} y2={270} stroke="rgba(0,0,0,.18)" />
          <circle cx={150 + dx * 120} cy={150 + dy * 120} r={22} fill={miscue ? '#FF453A' : '#4DA3FF'} fillOpacity={0.9} stroke="#fff" strokeWidth={3} />
          <circle cx={150 + dx * 120} cy={150 + dy * 120} r={4} fill="#fff" />
        </svg>
        <p className="ln-lab-note">{T.zone}</p>
        <div className="ln-range">
          <label htmlFor={`${uid}-h`}>{T.height}</label>
          <input id={`${uid}-h`} type="range" min={-0.8} max={0.8} step={0.05} value={-dy} onChange={(e) => setTip(dx, -Number(e.target.value))} aria-valuetext={tipLabel} />
        </div>
        <div className="ln-range">
          <label htmlFor={`${uid}-s`}>{T.side}</label>
          <input id={`${uid}-s`} type="range" min={-0.8} max={0.8} step={0.05} value={dx} onChange={(e) => setTip(Number(e.target.value), dy)} aria-valuetext={tipLabel} />
        </div>
      </div>
      <div className="ln-spin-table">
        <svg className="ln-svg" viewBox="0 0 1000 560" role="img" aria-label={`${name}. ${inOff ? T.inOff : ''}`}>
          <Cloth w={1000} h={560} />
          {SPOCKETS.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={i === 1 || i === 4 ? 26 : 32} fill="url(#ln-pocket)" />)}
          <line x1={O[0]} y1={O[1]} x2={P[0]} y2={P[1]} stroke="#FFD60A" strokeWidth={3} strokeDasharray="10 7" opacity={0.75} />
          <line x1={Q[0]} y1={Q[1]} x2={G[0]} y2={G[1]} stroke="#fff" strokeOpacity={0.7} strokeWidth={3} strokeDasharray="1 8" strokeLinecap="round" />
          {path.length > 1 && <polyline points={pts(path)} fill="none" stroke={colour} strokeWidth={4} strokeDasharray="12 8" strokeLinejoin="round" />}
          {path.length > 1 && <circle cx={last[0]} cy={last[1]} r={r} fill="none" stroke={inOff ? '#FF453A' : colour} strokeWidth={3} strokeDasharray="5 4" />}
          <Ball c="red" p={objP} r={r} o={objO} />
          <Ball c="white" p={cueP} r={r} />
          {Math.abs(k) < 0.08 && mode === 'straight' && t >= 1 && <text x={G[0]} y={G[1] + 56} textAnchor="middle" fontSize={22} fill="#6CB6FF" fontWeight={700}>STOP</text>}
        </svg>
        <div className="ln-lab-panel">
          <div className="ln-seg" role="group" aria-label={T.straight + ' / ' + T.cut}>
            {(['straight', 'cut'] as const).map((m) => (
              <button key={m} type="button" className="ln-pill" aria-pressed={mode === m} onClick={() => { setMode(m); reset(); }}>{T[m]}</button>
            ))}
          </div>
          <div className="ln-range">
            <label htmlFor={`${uid}-p`}>{T.power}</label>
            <input id={`${uid}-p`} type="range" min={1} max={5} step={1} value={power} onChange={(e) => { setPower(Number(e.target.value)); reset(); }} />
            <output htmlFor={`${uid}-p`}>{power}/5</output>
          </div>
          <p className="ln-lab-result" style={{ color: colour === '#FFFFFF' ? undefined : colour }}><b>{name}</b></p>
          {miscue && <p className="ln-lab-warn" role="alert">{T.miscue}</p>}
          {inOff && <p className="ln-lab-warn" role="alert">{T.inOff}</p>}
          {Math.abs(dx) > 0.12 && <p className="ln-lab-note">{T.sideTip}</p>}
          <button type="button" className="btn btn-primary" onClick={start} disabled={running}>{t >= 1 ? T.again : T.play}</button>
        </div>
      </div>
    </div>
  );
}

/* ======================= Break builder ======================= */
const ORDER: { c: BallColor; v: number; n: string }[] = [
  { c: 'yellow', v: 2, n: 'yellow' }, { c: 'green', v: 3, n: 'green' }, { c: 'brown', v: 4, n: 'brown' },
  { c: 'blue', v: 5, n: 'blue' }, { c: 'pink', v: 6, n: 'pink' }, { c: 'black', v: 7, n: 'black' },
];
const BREAK_DEFAULT: Strings = {
  reds: 'Reds left', score: 'This break', max: 'Highest break still possible', onRed: 'You are on a red', onColour: 'You are on a colour: any one you like',
  onClear: 'Colours in order: next is the {ball}', potRed: 'Pot a red', potColour: 'Pot the {ball}', miss: 'Miss', restart: 'New break',
  respot: 'The {ball} goes back on its spot.', stays: 'The {ball} stays down.', missed: 'Break over: {n}. Your opponent comes to the table.',
  max147: 'Maximum! 15 reds with 15 blacks, then all the colours: 147.', cleared: 'Table cleared! A total clearance of {n}.',
  tip: 'For the maximum, take the black after every red. The highest still possible drops every time you choose a lower colour.',
  history: 'Balls potted', yellow: 'yellow', green: 'green', brown: 'brown', blue: 'blue', pink: 'pink', black: 'black', red: 'red',
};

export function BreakBuilder({ s }: { s?: Strings }) {
  const T = { ...BREAK_DEFAULT, ...s };
  const [reds, setReds] = useState(15);
  const [phase, setPhase] = useState<'red' | 'colour' | 'clear'>('red');
  const [next, setNext] = useState(0);
  const [score, setScore] = useState(0);
  const [hist, setHist] = useState<BallColor[]>([]);
  const [msg, setMsg] = useState('');
  const [over, setOver] = useState(false);
  const remaining = phase === 'clear' ? ORDER.slice(next).reduce((a, b) => a + b.v, 0) : reds * 8 + 27 + (phase === 'colour' ? 7 : 0);
  const best = score + remaining;
  const done = phase === 'clear' && next >= ORDER.length;

  const potRed = () => {
    setReds(reds - 1); setScore(score + 1); setHist([...hist, 'red']); setPhase('colour'); setMsg('');
  };
  const potColour = (i: number) => {
    const b = ORDER[i]; const sc = score + b.v;
    setScore(sc); setHist([...hist, b.c]);
    if (phase === 'colour') {
      setMsg(fill(T.respot, { ball: T[b.n] }));
      setPhase(reds > 0 ? 'red' : 'clear'); if (reds === 0) setNext(0);
    } else {
      setMsg(fill(T.stays, { ball: T[b.n] }));
      setNext(next + 1);
      if (next + 1 >= ORDER.length) setMsg(sc === 147 ? T.max147 : fill(T.cleared, { n: sc }));
    }
  };
  const restart = () => { setReds(15); setPhase('red'); setNext(0); setScore(0); setHist([]); setMsg(''); setOver(false); };

  return (
    <div className="ln-lab ln-break">
      <div className="ln-break-board">
        <div className="ln-stat"><span>{T.score}</span><b className="tabular">{score}</b></div>
        <div className="ln-stat"><span>{T.max}</span><b className="tabular">{over ? score : best}</b></div>
        <div className="ln-stat"><span>{T.reds}</span><b className="tabular">{reds}</b></div>
      </div>
      <div className="ln-reds" aria-hidden="true">
        {Array.from({ length: 15 }, (_, i) => <span key={i} className={`ln-dot${i < reds ? '' : ' is-gone'}`} />)}
      </div>
      <p className="ln-break-state" aria-live="polite">
        {over ? fill(T.missed, { n: score }) : done ? msg : phase === 'red' ? T.onRed : phase === 'colour' ? T.onColour : fill(T.onClear, { ball: T[ORDER[next].n] })}
      </p>
      <div className="ln-break-balls">
        <button type="button" className="ln-ballbtn" style={{ ['--bc' as string]: 'var(--ball-red)' }} disabled={over || phase !== 'red'} onClick={potRed} aria-label={T.potRed}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx={20} cy={20} r={17} fill="url(#ln-g-red)" /><text x={20} y={25.5} textAnchor="middle" fontSize={15} fontWeight={800} fill="#fff">1</text></svg>
          <span>{T.red}</span>
        </button>
        {ORDER.map((b, i) => {
          const enabled = !over && (phase === 'colour' || (phase === 'clear' && i === next));
          return (
            <button key={b.c} type="button" className="ln-ballbtn" disabled={!enabled} onClick={() => potColour(i)} aria-label={fill(T.potColour, { ball: T[b.n] })}>
              <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx={20} cy={20} r={17} fill={`url(#ln-g-${b.c})`} /><text x={20} y={25.5} textAnchor="middle" fontSize={15} fontWeight={800} fill={b.c === 'yellow' || b.c === 'pink' ? '#111' : '#fff'}>{b.v}</text></svg>
              <span>{T[b.n]}</span>
            </button>
          );
        })}
      </div>
      {msg && !done && !over && <p className="ln-lab-note">{msg}</p>}
      <ol className="ln-hist" aria-label={T.history}>
        {hist.map((c, i) => <li key={i} className={`ln-hist-ball is-${c}`} title={T[c]} />)}
      </ol>
      <p className="ln-lab-note">{T.tip}</p>
      <div className="actions">
        {!over && !done && <button type="button" className="btn btn-ghost" onClick={() => setOver(true)} disabled={score === 0}>{T.miss}</button>}
        <button type="button" className="btn btn-primary" onClick={restart}>{T.restart}</button>
      </div>
    </div>
  );
}

/* ======================= Snookers calculator ======================= */
const SNK_DEFAULT: Strings = {
  reds: 'Reds left on the table', on: 'Ball on now', onRed: 'A red', onColour: 'A colour (after a red)', onStage: 'Colours stage: the',
  behind: 'You are behind by', points: 'points', remaining: 'Points remaining', need: 'Snookers needed',
  ok: 'You can still win without snookers: you need {n} of the {r} points left.', level: 'You can only tie: a level score at the end means a re-spotted black decides the frame.',
  snookers: 'You need {k} snooker{s}: your opponent must foul {k} time{s} at {p} points each (at least {pts} penalty points).',
  explain: 'Points remaining = reds × 8 (a red plus the black each time) + 27 for the colours. When you need more than that, you need fouls from your opponent: snookers.',
  yellow: 'yellow', green: 'green', brown: 'brown', blue: 'blue', pink: 'pink', black: 'black',
};

export function SnookersCalc({ s }: { s?: Strings }) {
  const T = { ...SNK_DEFAULT, ...s };
  const uid = useId();
  const [reds, setReds] = useState(3);
  const [on, setOn] = useState<'red' | 'colour' | number>('red');
  const [behind, setBehind] = useState(40);
  const onNow = reds === 0 && on === 'red' ? 0 : on;
  const remaining = typeof onNow === 'number'
    ? ORDER.slice(onNow).reduce((a, b) => a + b.v, 0)
    : reds * 8 + 27 + (onNow === 'colour' ? 7 : 0);
  const penalty = typeof onNow === 'number' ? Math.max(4, ORDER[onNow].v) : 4;
  const short = behind - remaining;
  const k = short > 0 ? Math.ceil(short / penalty) : 0;
  const result = short < 0 ? fill(T.ok, { n: behind + 1, r: remaining }) : short === 0 ? T.level
    : fill(T.snookers, { k, s: k > 1 ? 's' : '', p: penalty, pts: short });

  return (
    <div className="ln-lab ln-snk">
      <div className="ln-snk-inputs">
        <div className="ln-range">
          <label htmlFor={`${uid}-r`}>{T.reds}</label>
          <input id={`${uid}-r`} type="range" min={0} max={15} value={reds} onChange={(e) => { const n = Number(e.target.value); setReds(n); if (n === 0 && on === 'red') setOn(0); if (n > 0 && typeof on === 'number') setOn('red'); }} />
          <output htmlFor={`${uid}-r`}>{reds}</output>
        </div>
        <fieldset className="ln-seg">
          <legend>{T.on}</legend>
          {reds > 0 ? (
            <>
              <button type="button" className="ln-pill" aria-pressed={on === 'red'} onClick={() => setOn('red')}>{T.onRed}</button>
              <button type="button" className="ln-pill" aria-pressed={on === 'colour'} onClick={() => setOn('colour')}>{T.onColour}</button>
            </>
          ) : (
            <>
              <button type="button" className="ln-pill" aria-pressed={on === 'colour'} onClick={() => setOn('colour')}>{T.onColour}</button>
              {ORDER.map((b, i) => (
                <button key={b.c} type="button" className="ln-pill" aria-pressed={on === i} onClick={() => setOn(i)}>
                  <span className="ball" style={{ background: `var(--ball-${b.c === 'black' ? 'grey' : b.c})` }} />{T[b.n]}
                </button>
              ))}
            </>
          )}
        </fieldset>
        <div className="ln-range">
          <label htmlFor={`${uid}-b`}>{T.behind}</label>
          <input id={`${uid}-b`} type="range" min={0} max={150} value={behind} onChange={(e) => setBehind(Number(e.target.value))} />
          <output htmlFor={`${uid}-b`}>{behind} {T.points}</output>
        </div>
      </div>
      <div className="ln-snk-out" aria-live="polite">
        <div className="ln-stat"><span>{T.remaining}</span><b className="tabular">{remaining}</b></div>
        <div className={`ln-stat${k > 0 ? ' is-alert' : ''}`}><span>{T.need}</span><b className="tabular">{k}</b></div>
        <p className="ln-snk-result">{result}</p>
        <p className="ln-lab-note">{T.explain}</p>
      </div>
    </div>
  );
}

