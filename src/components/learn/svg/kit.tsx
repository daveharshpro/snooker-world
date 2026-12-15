/**
 * Drawing kit for the Learn pages: a to-scale snooker table (millimetres, WPBSA dimensions),
 * glossy balls, guide lines, labels, and a tiny animation engine that turns ball waypoints
 * into CSS keyframes. Server-safe: no hooks, so it renders on the server and in client labs.
 *
 * Table coordinates: x runs from the baulk cushion (0) to the top cushion (W); y from one
 * side cushion (0) to the other (H). Viewed from the baulk end, yellow is on the right: y > MID.
 */
import type { CSSProperties, ReactNode } from 'react';
import type { BallColor } from '@/lib/learn/types';

export const W = 3569;
export const H = 1778;
export const MID = H / 2;
export const R = 26.25;               // real ball radius, 52.5 mm balls
export const BAULK = 737;             // baulk line, 737 mm from the baulk cushion
export const D_R = 292;               // radius of the D
export type Pt = [number, number];

export const SPOTS: Record<'yellow' | 'green' | 'brown' | 'blue' | 'pink' | 'black', Pt> = {
  yellow: [BAULK, MID + D_R], green: [BAULK, MID - D_R], brown: [BAULK, MID],
  blue: [W / 2, MID], pink: [(W / 2 + W) / 2, MID], black: [W - 324, MID],
};
export const POCKETS = {
  baulkLeft: [0, 0] as Pt, middleLeft: [W / 2, 0] as Pt, topLeft: [W, 0] as Pt,
  baulkRight: [0, H] as Pt, middleRight: [W / 2, H] as Pt, topRight: [W, H] as Pt,
};
export const FULL_VIEW: [number, number, number, number] = [-170, -170, W + 340, H + 340];

/* ---------- vector helpers ---------- */
export const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
export const len = (a: Pt) => Math.hypot(a[0], a[1]);
export const unit = (a: Pt): Pt => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
export const dir = (from: Pt, to: Pt) => unit(sub(to, from));
export const rot = (a: Pt, deg: number): Pt => {
  const r = (deg * Math.PI) / 180; const c = Math.cos(r); const s = Math.sin(r);
  return [a[0] * c - a[1] * s, a[0] * s + a[1] * c];
};
export const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const n = (v: number) => Math.round(v * 10) / 10;

/** Where the cue ball's centre must be when it strikes `obj` to send it towards `target`. */
export const ghostBall = (obj: Pt, target: Pt, r = R): Pt => sub(obj, mul(dir(obj, target), 2 * r));

/** A triangle of reds pointing at the pink: 5 rows for 15 reds, 4 for 10, 3 for 6. */
export function rack(rows = 5, r = R, apexX = SPOTS.pink[0] + 2 * r + 3, cy = MID): Pt[] {
  const out: Pt[] = [];
  const dx = r * Math.sqrt(3) + 1.5;
  for (let row = 0; row < rows; row++)
    for (let i = 0; i <= row; i++) out.push([apexX + row * dx, cy + (i - row / 2) * (2 * r + 1.5)]);
  return out;
}

export const poly = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${n(p[0])} ${n(p[1])}`).join(' ');
export const quad = (a: Pt, c: Pt, b: Pt) => `M${n(a[0])} ${n(a[1])} Q${n(c[0])} ${n(c[1])} ${n(b[0])} ${n(b[1])}`;

/* ---------- animation keys ---------- */
export interface Key { at: number; x?: number; y?: number; o?: number; s?: number; e?: string }

const easeOutDist = (d: number) => 1 - Math.sqrt(Math.max(0, 1 - d)); // time at which a decelerating ball has covered d of its run

/** Keys for a ball rolling along a polyline (cushion to cushion), slowing down as it goes. */
export function along(pts: Pt[], at0: number, at1: number, steps = 5): Key[] {
  const segs: [Pt, Pt, number][] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) { const l = len(sub(pts[i], pts[i - 1])); segs.push([pts[i - 1], pts[i], l]); total += l; }
  const keys: Key[] = [];
  let done = 0;
  for (const [a, b, l] of segs) {
    for (let s = 1; s <= steps; s++) {
      const d = (done + (l * s) / steps) / (total || 1);
      const p = lerp(a, b, s / steps);
      keys.push({ at: at0 + (at1 - at0) * easeOutDist(d), x: p[0], y: p[1], e: 'linear' });
    }
    done += l;
  }
  keys[keys.length - 1].e = undefined;
  return keys;
}

/** Keys along a quadratic curve (a ball bending with spin), slowing down. */
export function alongCurve(a: Pt, c: Pt, b: Pt, at0: number, at1: number, steps = 12): Key[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]);
  }
  return along(pts, at0, at1, 1);
}

/** A ball rolling into a pocket and dropping out of sight. */
export function pot(from: Pt, pocket: Pt, at0: number, at1: number): Key[] {
  const inside = add(pocket, mul(dir(from, pocket), 30));
  return [...along([from, pocket], at0, at1 - 0.02, 3), { at: at1, x: inside[0], y: inside[1], o: 0, s: 0.55 }];
}

/** A potted colour coming back onto its spot. */
export function respot(spot: Pt, at: number): Key[] {
  return [{ at, x: spot[0], y: spot[1], o: 0, s: 1, e: 'linear' }, { at: at + 0.06, o: 1 }];
}

/* ---------- shared SVG definitions (rendered once per page) ---------- */
const BALL_STOPS: Record<BallColor, [string, string, string]> = {
  red: ['#FF9A8F', '#D81B2C', '#5E0810'], yellow: ['#FFF6B8', '#F2C200', '#7D5F00'],
  green: ['#9BE8B3', '#1F9D55', '#0A4123'], brown: ['#E3B48C', '#8A5532', '#3A1F10'],
  blue: ['#A9CBFF', '#2463D1', '#0B2762'], pink: ['#FFD9E5', '#F27BA1', '#8E3352'],
  black: ['#8A9099', '#1E2228', '#000000'], white: ['#FFFFFF', '#F2EEE3', '#A29C8E'],
};
const ARROWS: Record<string, string> = { w: '#FFFFFF', y: '#FFD60A', r: '#FF6B61', b: '#6CB6FF', g: '#5BE584', p: '#FF7AA2' };

export function LearnDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute', overflow: 'hidden' }}>
      <defs>
        {Object.entries(BALL_STOPS).map(([c, [l, m, d]]) => (
          <radialGradient key={c} id={`ln-g-${c}`} cx=".4" cy=".36" r=".7" fx=".33" fy=".27">
            <stop offset="0" stopColor={l} /><stop offset=".5" stopColor={m} /><stop offset="1" stopColor={d} />
          </radialGradient>
        ))}
        <radialGradient id="ln-cloth" cx=".5" cy=".46" r=".75">
          <stop offset="0" stopColor="#17985A" /><stop offset=".6" stopColor="#0E7243" /><stop offset="1" stopColor="#095230" />
        </radialGradient>
        <linearGradient id="ln-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7A4526" /><stop offset=".5" stopColor="#552B14" /><stop offset="1" stopColor="#3B1C0B" />
        </linearGradient>
        <radialGradient id="ln-pocket" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#000" /><stop offset=".75" stopColor="#050505" /><stop offset="1" stopColor="#262019" />
        </radialGradient>
        <linearGradient id="ln-skin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E9B48F" /><stop offset="1" stopColor="#B97A55" />
        </linearGradient>
        <linearGradient id="ln-ash" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F3DFB8" /><stop offset="1" stopColor="#C9A66B" />
        </linearGradient>
        <linearGradient id="ln-ebony" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4A3426" /><stop offset="1" stopColor="#1C120C" />
        </linearGradient>
        {Object.entries(ARROWS).map(([k, c]) => (
          <marker key={k} id={`ln-ah-${k}`} viewBox="0 0 10 10" refX="6.5" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={c} />
          </marker>
        ))}
      </defs>
    </svg>
  );
}

/* ---------- table ---------- */
export function TableBed({ markings = true }: { markings?: boolean }) {
  const pockets: [Pt, number][] = [
    [[-14, -14], 64], [[W / 2, -34], 54], [[W + 14, -14], 64],
    [[-14, H + 14], 64], [[W / 2, H + 34], 54], [[W + 14, H + 14], 64],
  ];
  return (
    <g>
      <rect x={-150} y={-150} width={W + 300} height={H + 300} rx={80} fill="url(#ln-wood)" />
      <rect x={-148} y={-148} width={W + 296} height={H + 296} rx={78} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth={5} />
      <rect x={-46} y={-46} width={W + 92} height={H + 92} rx={12} fill="#0A4A2A" />
      <rect x={0} y={0} width={W} height={H} fill="url(#ln-cloth)" />
      {pockets.map(([p, r], i) => <circle key={i} cx={p[0]} cy={p[1]} r={r} fill="url(#ln-pocket)" />)}
      {markings && (
        <g stroke="rgba(255,255,255,.5)" strokeWidth={5} fill="none">
          <line x1={BAULK} y1={0} x2={BAULK} y2={H} />
          <path d={`M${BAULK} ${MID - D_R}A${D_R} ${D_R} 0 0 0 ${BAULK} ${MID + D_R}`} />
          {Object.values(SPOTS).map((s, i) => <circle key={i} cx={s[0]} cy={s[1]} r={7} fill="rgba(255,255,255,.55)" stroke="none" />)}
        </g>
      )}
    </g>
  );
}

export function Ball({ c, x, y, r = R, text, ring }: { c: BallColor; x: number; y: number; r?: number; text?: string; ring?: string }) {
  return (
    <g>
      {ring && <circle className="ln-pulse" cx={x} cy={y} r={r * 1.55} fill="none" stroke={ring} strokeWidth={r * 0.18} />}
      <circle cx={x} cy={y} r={r} fill={`url(#ln-g-${c})`} stroke="rgba(0,0,0,.45)" strokeWidth={r * 0.05} />
      {text && (
        <text x={x} y={y} dy=".35em" textAnchor="middle" fontSize={r * 0.95} fontWeight={800}
          fill={c === 'yellow' || c === 'white' || c === 'pink' ? '#111' : '#fff'}>{text}</text>
      )}
    </g>
  );
}

/* ---------- scenes ---------- */
export type LineKind = 'cue' | 'obj' | 'aim' | 'block' | 'tangent' | 'good' | 'top' | 'screw' | 'solid';
const LINE: Record<LineKind, { c: string; dash: 'dash' | 'dot' | 'none'; m?: string }> = {
  cue: { c: '#FFFFFF', dash: 'dash', m: 'w' }, obj: { c: '#FFD60A', dash: 'dash', m: 'y' },
  aim: { c: 'rgba(255,255,255,.75)', dash: 'dot', m: 'w' }, block: { c: '#FF6B61', dash: 'dash' },
  tangent: { c: '#6CB6FF', dash: 'dash', m: 'b' }, good: { c: '#5BE584', dash: 'dash', m: 'g' },
  top: { c: '#5BE584', dash: 'dash', m: 'g' }, screw: { c: '#FF7AA2', dash: 'dash', m: 'p' }, solid: { c: '#FFFFFF', dash: 'none' },
};

export interface SBall { c: BallColor; x: number; y: number; r?: number; keys?: Key[]; o?: number; ghost?: boolean; ring?: string; text?: string }
export interface SLine { d: string; k?: LineKind; arrow?: boolean; draw?: [number, number]; w?: number; o?: number; at?: [number, number] }
export interface SText { x: number; y: number; t: string; a?: 'start' | 'middle' | 'end'; s?: number; c?: string; at?: [number, number]; rot?: number }
export interface SceneSpec {
  view: [number, number, number, number];
  dur?: number; once?: boolean; table?: boolean; markings?: boolean;
  balls?: SBall[]; lines?: SLine[]; texts?: SText[];
  under?: ReactNode; over?: ReactNode; fs?: number;
}

const pct = (t: number) => `${Math.min(100, Math.max(0, t * 100)).toFixed(2)}%`;

function ballFrames(name: string, b: SBall): string {
  type K = { at: number; x: number; y: number; o: number; s: number; e?: string };
  const ks: K[] = [{ at: 0, x: b.x, y: b.y, o: b.o ?? 1, s: 1 }];
  for (const k of b.keys ?? []) {
    const p = ks[ks.length - 1];
    const next = { at: k.at, x: k.x ?? p.x, y: k.y ?? p.y, o: k.o ?? p.o, s: k.s ?? p.s, e: k.e };
    if (k.at === 0) ks[0] = next; else ks.push(next);
  }
  if (ks[ks.length - 1].at < 1) ks.push({ ...ks[ks.length - 1], at: 1, e: undefined });
  return `@keyframes ${name}{${ks.map((k) =>
    `${pct(k.at)}{transform:translate(${n(k.x - b.x)}px,${n(k.y - b.y)}px) scale(${k.s});opacity:${k.o}${k.e ? `;animation-timing-function:${k.e}` : ''}}`).join('')}}`;
}
const windowFrames = (name: string, [a, b]: [number, number]) =>
  `@keyframes ${name}{0%,${pct(Math.max(0, a - 0.001))}{opacity:0}${pct(Math.min(1, a + 0.03))},${pct(b)}{opacity:1}${pct(Math.min(1, b + 0.03))},100%{opacity:${b >= 1 ? 1 : 0}}}`;
const drawFrames = (name: string, [a, b]: [number, number]) =>
  `@keyframes ${name}{0%,${pct(a)}{stroke-dashoffset:1}${pct(b)},100%{stroke-dashoffset:0}}`;

/** An animated (or still) diagram: table, guide lines, balls with waypoints, labels. */
export function Scene({ id, spec, label }: { id: string; spec: SceneSpec; label: string }) {
  const [vx, vy, vw, vh] = spec.view;
  const u = vw / 1000;
  const fs = spec.fs ?? u * 30;
  const dur = spec.dur ?? 6;
  const css: string[] = [];
  const play = (name: string, timing = 'cubic-bezier(.25,.7,.4,1)'): CSSProperties =>
    ({ animation: `${name} ${dur}s ${timing} ${spec.once ? '1 both' : 'infinite'}` });

  return (
    <svg className="ln-svg" viewBox={`${vx} ${vy} ${vw} ${vh}`} role="img" aria-label={label}>
      {spec.table !== false && <TableBed markings={spec.markings !== false} />}
      {spec.under}
      {(spec.lines ?? []).map((l, i) => {
        const st = LINE[l.k ?? 'cue'];
        const sw = (l.w ?? 1) * u * 3.4;
        const name = `${id}-l${i}`;
        let style: CSSProperties | undefined;
        if (l.draw) { css.push(drawFrames(name, l.draw)); style = play(name, 'linear'); }
        else if (l.at) { css.push(windowFrames(name, l.at)); style = play(name, 'linear'); }
        const dash = l.draw ? '1' : st.dash === 'dash' ? `${sw * 3} ${sw * 2.2}` : st.dash === 'dot' ? `${sw * 0.2} ${sw * 2}` : undefined;
        return (
          <path key={i} d={l.d} fill="none" stroke={st.c} strokeWidth={sw} strokeOpacity={l.o ?? 0.92} strokeLinecap="round" strokeLinejoin="round"
            strokeDasharray={dash} pathLength={l.draw ? 1 : undefined} markerEnd={l.arrow !== false && st.m ? `url(#ln-ah-${st.m})` : undefined} style={style} />
        );
      })}
      {(spec.balls ?? []).map((b, i) => {
        const r = b.r ?? R;
        if (b.ghost) return <circle key={i} cx={b.x} cy={b.y} r={r} fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.8)" strokeWidth={r * 0.08} strokeDasharray={`${r * 0.3} ${r * 0.22}`} />;
        const name = `${id}-b${i}`;
        const animated = !!b.keys?.length || (b.o ?? 1) !== 1;
        if (animated) css.push(ballFrames(name, b));
        return (
          <g key={i} className={animated ? 'ln-anim' : undefined} style={animated ? { ...play(name), transformBox: 'fill-box', transformOrigin: 'center', opacity: b.o ?? 1 } : undefined}>
            <Ball c={b.c} x={b.x} y={b.y} r={r} text={b.text} ring={b.ring} />
          </g>
        );
      })}
      {spec.over}
      {(spec.texts ?? []).map((t, i) => {
        const name = `${id}-t${i}`;
        if (t.at) css.push(windowFrames(name, t.at));
        const size = t.s ?? fs;
        return (
          <text key={i} x={t.x} y={t.y} textAnchor={t.a ?? 'middle'} fontSize={size} fontWeight={650} fill={t.c ?? '#fff'}
            stroke="rgba(0,0,0,.62)" strokeWidth={size * 0.2} paintOrder="stroke" strokeLinejoin="round"
            transform={t.rot ? `rotate(${t.rot} ${t.x} ${t.y})` : undefined} style={t.at ? { ...play(name, 'linear'), animationFillMode: 'both' } : undefined}>{t.t}</text>
        );
      })}
      {css.length > 0 && <style>{css.join('')}</style>}
    </svg>
  );
}

/** A plain illustration frame for drawings that aren't table scenes. */
export function Art({ view, label, children, css, className }: { view: string; label: string; children: ReactNode; css?: string; className?: string }) {
  return (
    <svg className={`ln-svg${className ? ` ${className}` : ''}`} viewBox={view} role="img" aria-label={label}>
      {children}
      {css && <style>{css}</style>}
    </svg>
  );
}

/** Label with a thin leader line to the thing it names. */
export function Callout({ x, y, tx, ty, t, a = 'start', s = 15, c = 'currentColor' }: { x: number; y: number; tx: number; ty: number; t: string | string[]; a?: 'start' | 'middle' | 'end'; s?: number; c?: string }) {
  const lines = Array.isArray(t) ? t : [t];
  return (
    <g className="ln-callout">
      <line x1={x} y1={y} x2={tx} y2={ty + (ty > y ? -s * 0.9 : s * 0.35 * lines.length)} stroke={c} strokeOpacity={0.55} strokeWidth={1.4} />
      <circle cx={x} cy={y} r={3.5} fill={c} />
      <text x={tx} y={ty} textAnchor={a} fontSize={s} fontWeight={600} fill={c}>
        {lines.map((l, i) => <tspan key={i} x={tx} dy={i ? s * 1.2 : 0}>{l}</tspan>)}
      </text>
    </g>
  );
}
