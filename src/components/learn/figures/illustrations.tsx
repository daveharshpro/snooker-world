/**
 * Illustrations that aren't table scenes: the player's body, equipment and explainer
 * diagrams. Ink uses currentColor so the drawings follow the light and dark themes.
 */
import type { ReactNode } from 'react';
import { Art, Ball, Callout, rack, type Pt } from '../svg/kit';
import type { BallColor } from '@/lib/learn/types';

const SKIN = 'url(#ln-skin)';
const cloth = (x: number, y: number, w: number, h: number, rx = 16) => <rect x={x} y={y} width={w} height={h} rx={rx} fill="url(#ln-cloth)" />;

/* ---------------- The player ---------------- */
export function StanceSide() {
  return (
    <Art view="0 70 900 450" label="Side view of a snooker stance: chin just above the cue, bridge arm straight, forearm vertical, back leg straight, front knee relaxed">
      <line x1={0} y1={500} x2={900} y2={500} stroke="currentColor" strokeOpacity={0.25} strokeWidth={3} />
      {/* table */}
      <rect x={0} y={286} width={360} height={8} fill="#118A4E" />
      <rect x={0} y={294} width={360} height={24} fill="url(#ln-wood)" />
      <rect x={10} y={318} width={340} height={30} fill="#4A2511" />
      <rect x={30} y={348} width={36} height={152} fill="#3B1C0B" /><rect x={290} y={348} width={36} height={152} fill="#3B1C0B" />
      <circle cx={225} cy={276} r={10} fill="url(#ln-g-white)" />
      {/* cue */}
      <polygon points="238,278 480,290 480,298 238,282" fill="url(#ln-ash)" />
      <polygon points="480,290 660,298 660,310 480,298" fill="url(#ln-ebony)" />
      {/* player */}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.92}>
        <line x1={432} y1={266} x2={566} y2={262} strokeWidth={46} />
        <line x1={446} y1={268} x2={300} y2={284} strokeWidth={14} />
        <line x1={452} y1={262} x2={500} y2={212} strokeWidth={16} />
        <line x1={500} y1={212} x2={500} y2={290} strokeWidth={13} />
        <polyline points="575,272 590,492 632,498" strokeWidth={20} />
        <polyline points="556,274 522,385 502,492 462,498" strokeWidth={20} />
      </g>
      <circle cx={392} cy={250} r={24} fill="currentColor" opacity={0.92} />
      <ellipse cx={288} cy={284} rx={18} ry={7} fill={SKIN} />
      <circle cx={500} cy={294} r={10} fill={SKIN} />
      <path d="M488 294V282H500" fill="none" stroke="#FFD60A" strokeWidth={2.5} />
      <g>
        <Callout s={22} x={392} y={240} tx={250} ty={130} a="middle" t="Chin just above the cue" />
        <Callout s={22} x={330} y={281} tx={150} ty={470} a="middle" t="Bridge arm straight" />
        <Callout s={22} x={500} y={250} tx={560} ty={120} t={['Forearm hangs straight down,', 'about 90° to the cue']} />
        <Callout s={22} x={586} y={420} tx={640} ty={430} t="Back leg straight" />
        <Callout s={22} x={520} y={388} tx={455} ty={455} a="end" t="Front knee relaxed" />
        <Callout s={22} x={640} y={304} tx={655} ty={355} t="Cue as level as possible" />
      </g>
    </Art>
  );
}

export function Feet() {
  return (
    <Art view="0 0 520 440" label="Feet seen from above: the right foot on the line of the shot and turned out, the left foot forward and to the left">
      <line x1={260} y1={430} x2={260} y2={36} stroke="currentColor" strokeOpacity={0.6} strokeWidth={3} strokeDasharray="10 8" markerEnd="url(#ln-ah-w)" />
      <text x={260} y={22} textAnchor="middle" fontSize={16} fill="currentColor" fontWeight={600}>Line of the shot</text>
      <ellipse cx={268} cy={330} rx={30} ry={70} transform="rotate(48 268 330)" fill="currentColor" opacity={0.85} />
      <ellipse cx={168} cy={228} rx={30} ry={70} transform="rotate(14 168 228)" fill="currentColor" opacity={0.85} />
      <line x1={178} y1={300} x2={262} y2={300} stroke="#FFD60A" strokeWidth={2.5} markerStart="url(#ln-ah-y)" markerEnd="url(#ln-ah-y)" />
      <text x={172} y={326} textAnchor="end" fontSize={17} fill="#FFD60A" fontWeight={600}>about shoulder width</text>
      <Callout s={17} x={290} y={350} tx={330} ty={392} t={['Right foot on the line,', 'turned out']} />
      <Callout s={17} x={150} y={190} tx={20} ty={86} t={['Left foot a comfortable step', 'forward and to the left']} />
      <text x={20} y={425} fontSize={14} fill="currentColor" opacity={0.75}>Left-handed? Mirror everything.</text>
    </Art>
  );
}

export function Grip() {
  return (
    <Art view="0 0 640 380" label="The grip: forearm hanging straight down, thumb and first two fingers holding the cue lightly, back fingers barely touching">
      <polygon points="20,266 330,264 330,276 20,272" fill="url(#ln-ash)" />
      <polygon points="330,264 620,261 620,279 330,276" fill="url(#ln-ebony)" />
      <line x1={384} y1={30} x2={384} y2={226} stroke="currentColor" strokeWidth={44} strokeLinecap="round" opacity={0.9} />
      <rect x={352} y={226} width={64} height={40} rx={18} fill={SKIN} />
      <rect x={342} y={252} width={30} height={13} rx={6} fill={SKIN} stroke="rgba(0,0,0,.25)" />
      {[358, 371, 384, 397].map((x, i) => <rect key={x} x={x} y={i > 1 ? 272 : 268} width={11.5} height={i > 1 ? 22 : 26} rx={5.5} fill={SKIN} stroke="rgba(0,0,0,.25)" />)}
      <g fontSize={16}>
        <Callout x={364} y={282} tx={60} ty={335} t="Thumb and first two fingers hold the cue" />
        <Callout x={402} y={290} tx={450} ty={345} t="Back fingers barely touch" />
        <Callout x={384} y={210} tx={450} ty={170} t={['Wrist relaxed,', 'hanging straight down']} />
      </g>
      <text x={30} y={70} fontSize={17} fill="currentColor" fontWeight={600}>
        <tspan x={30}>Hold it like a small bird:</tspan>
        <tspan x={30} dy={22} fontWeight={400} opacity={0.8}>firm enough to keep it,</tspan>
        <tspan x={30} dy={22} fontWeight={400} opacity={0.8}>loose enough not to squeeze.</tspan>
      </text>
    </Art>
  );
}

export function Bridge() {
  return (
    <Art view="0 0 780 380" label="The open bridge seen from the front, with the cue resting in the V between thumb and first finger, and from the side, about 20 to 30 centimetres behind the cue ball">
      {/* front view */}
      <rect x={20} y={310} width={360} height={22} rx={6} fill="url(#ln-cloth)" />
      <path d="M50 312C80 250 140 214 210 204C258 198 296 214 314 250L334 312Z" fill={SKIN} />
      <g stroke="rgba(0,0,0,.28)" strokeWidth={3} strokeLinecap="round">
        <line x1={128} y1={244} x2={88} y2={308} /><line x1={170} y1={226} x2={146} y2={308} /><line x1={214} y1={214} x2={206} y2={308} />
      </g>
      <line x1={300} y1={262} x2={322} y2={192} stroke={SKIN} strokeWidth={24} strokeLinecap="round" />
      <circle cx={294} cy={200} r={13} fill="url(#ln-ash)" stroke="rgba(0,0,0,.55)" strokeWidth={2} />
      <g fontSize={16}>
        <Callout x={110} y={290} tx={20} ty={60} t="Fingers spread wide, pressed into the cloth" />
        <Callout x={322} y={196} tx={20} ty={120} t="Thumb cocked up, tight against the first finger" />
        <Callout x={294} y={200} tx={20} ty={180} t="The cue slides in this V" />
      </g>
      <text x={200} y={365} textAnchor="middle" fontSize={15} fill="currentColor" opacity={0.75}>From the front</text>
      {/* side view */}
      <rect x={420} y={310} width={340} height={22} rx={6} fill="url(#ln-cloth)" />
      <circle cx={470} cy={296} r={14} fill="url(#ln-g-white)" />
      <path d="M620 312C632 290 648 282 664 284C684 288 700 300 712 312Z" fill={SKIN} />
      <polygon points="486,292 760,282 760,290 486,296" fill="url(#ln-ash)" />
      <line x1={486} y1={346} x2={656} y2={346} stroke="#FFD60A" strokeWidth={2.5} markerStart="url(#ln-ah-y)" markerEnd="url(#ln-ah-y)" />
      <text x={571} y={372} textAnchor="middle" fontSize={15} fill="#FFD60A" fontWeight={600}>20–30 cm (8–12 in)</text>
      <text x={590} y={250} textAnchor="middle" fontSize={15} fill="currentColor" opacity={0.75}>From the side: bridge length</text>
    </Art>
  );
}

export function SpecialBridges() {
  return (
    <Art view="0 0 960 290" label="Three special bridges: standing the hand up over a ball, the hand flat on the cushion rail, and the rest for long shots">
      {/* over a ball */}
      <rect x={10} y={258} width={300} height={18} rx={6} fill="url(#ln-cloth)" />
      <circle cx={55} cy={246} r={12} fill="url(#ln-g-white)" />
      <circle cx={150} cy={246} r={12} fill="url(#ln-g-red)" />
      <path d="M104 258C108 214 128 196 150 196C172 196 192 214 196 258" fill="none" stroke={SKIN} strokeWidth={14} strokeLinecap="round" />
      <polygon points="310,116 68,236 70,240 310,122" fill="url(#ln-ash)" />
      <text x={160} y={40} textAnchor="middle" fontSize={26} fontWeight={700} fill="currentColor">Over a ball</text>
      <text x={160} y={70} textAnchor="middle" fontSize={19} fill="currentColor" opacity={0.8}><tspan x={160}>Stand your hand up</tspan><tspan x={160} dy={22}>on the fingertips</tspan></text>
      {/* on the cushion */}
      <rect x={330} y={258} width={150} height={18} rx={6} fill="url(#ln-cloth)" />
      <path d="M470 276L470 222L488 196L630 196L630 276Z" fill="#0A4A2A" />
      <rect x={488} y={186} width={142} height={20} fill="url(#ln-wood)" />
      <circle cx={452} cy={246} r={12} fill="url(#ln-g-white)" />
      <ellipse cx={556} cy={180} rx={34} ry={9} fill={SKIN} />
      <polygon points="630,168 465,238 467,242 630,174" fill="url(#ln-ash)" />
      <text x={480} y={40} textAnchor="middle" fontSize={26} fontWeight={700} fill="currentColor">On the cushion</text>
      <text x={480} y={70} textAnchor="middle" fontSize={19} fill="currentColor" opacity={0.8}><tspan x={480}>Hand flat on the rail,</tspan><tspan x={480} dy={22}>cue between the fingers</tspan></text>
      {/* rest */}
      <rect x={650} y={258} width={300} height={18} rx={6} fill="url(#ln-cloth)" />
      <circle cx={690} cy={246} r={12} fill="url(#ln-g-white)" />
      <line x1={800} y1={236} x2={950} y2={252} stroke="#B08D57" strokeWidth={6} strokeLinecap="round" />
      <g stroke="#C9A227" strokeWidth={6} strokeLinecap="round"><line x1={786} y1={212} x2={812} y2={240} /><line x1={812} y1={212} x2={786} y2={240} /></g>
      <polygon points="950,196 704,240 706,244 950,202" fill="url(#ln-ash)" />
      <text x={800} y={40} textAnchor="middle" fontSize={26} fontWeight={700} fill="currentColor">The rest</text>
      <text x={800} y={70} textAnchor="middle" fontSize={19} fill="currentColor" opacity={0.8}><tspan x={800}>Cue on the head, elbow out,</tspan><tspan x={800} dy={22}>sight along the cue</tspan></text>
    </Art>
  );
}

export function DominantEye() {
  return (
    <Art view="0 0 640 300" label="Finding the dominant eye: look at a distant target through a small triangle made with your hands, then close each eye in turn">
      <circle cx={80} cy={150} r={50} fill="currentColor" opacity={0.85} />
      <circle cx={118} cy={130} r={7} fill="#fff" /><circle cx={118} cy={170} r={7} fill="#fff" />
      <path d="M290 110L330 150L290 190L250 150Z" fill={SKIN} />
      <path d="M290 140L300 150L290 160L280 150Z" className="ln-hole" fill="var(--background)" />
      <circle cx={580} cy={150} r={26} fill="none" stroke="#FF6B61" strokeWidth={5} /><circle cx={580} cy={150} r={9} fill="#FF6B61" />
      <line x1={125} y1={170} x2={554} y2={151} stroke="#5BE584" strokeWidth={3} strokeDasharray="8 6" />
      <line x1={125} y1={130} x2={276} y2={138} stroke="currentColor" strokeOpacity={0.5} strokeWidth={3} strokeDasharray="8 6" />
      <text x={300} y={238} textAnchor="middle" fontSize={16} fill="#5BE584" fontWeight={600}>This eye still sees the target: dominant</text>
      <text x={300} y={70} textAnchor="middle" fontSize={16} fill="currentColor" opacity={0.8}>This eye loses it behind your hands</text>
    </Art>
  );
}

function Face({ cx, cueX, label }: { cx: number; cueX: number; label: string[] }) {
  return (
    <g>
      <ellipse cx={cx} cy={112} rx={62} ry={74} fill="currentColor" opacity={0.85} />
      <circle cx={cx - 24} cy={102} r={7} fill="var(--background)" /><circle cx={cx + 24} cy={102} r={7} fill="var(--background)" />
      <polygon points={`${cueX - 4},190 ${cueX + 4},190 ${cueX + 13},290 ${cueX - 13},290`} fill="url(#ln-ash)" stroke="rgba(0,0,0,.3)" />
      <text x={cx} y={316} textAnchor="middle" fontSize={15} fill="currentColor" fontWeight={600}>
        {label.map((l, i) => <tspan key={i} x={cx} dy={i ? 19 : 0}>{l}</tspan>)}
      </text>
    </g>
  );
}

export function Sighting() {
  return (
    <Art view="0 0 640 360" label="Two ways to sight: the cue under the centre of the chin, or under the dominant eye">
      <Face cx={170} cueX={170} label={['Under the centre of the chin', '(most players)']} />
      <Face cx={470} cueX={494} label={['Under the dominant eye', '(here, the left eye)']} />
    </Art>
  );
}

/** The cue arm as a pendulum: only the forearm moves, hinged at the elbow. */
export function Pendulum() {
  const css = `
    .lnk-pend-arm{transform-origin:330px 110px;animation:lnk-arm 4.2s cubic-bezier(.45,0,.3,1) infinite}
    .lnk-pend-cue{animation:lnk-cue 4.2s cubic-bezier(.45,0,.3,1) infinite}
    .lnk-pend-ball{animation:lnk-ball 4.2s linear infinite}
    @keyframes lnk-arm{0%,14%{transform:rotate(0)}42%,54%{transform:rotate(-16deg)}66%{transform:rotate(11deg)}86%{transform:rotate(11deg)}100%{transform:rotate(0)}}
    @keyframes lnk-cue{0%,14%{transform:translateX(0)}42%,54%{transform:translateX(50px)}66%{transform:translateX(-34px)}86%{transform:translateX(-34px)}100%{transform:translateX(0)}}
    @keyframes lnk-ball{0%,62%{transform:translateX(0);opacity:1}74%{transform:translateX(-80px);opacity:0}99%{transform:translateX(-80px);opacity:0}100%{transform:translateX(0);opacity:1}}`;
  return (
    <Art view="0 0 640 400" label="The cue arm swings like a pendulum from the elbow: the shoulder and upper arm stay still while the forearm moves back, pauses and swings through" css={css}>
      <rect x={0} y={306} width={640} height={16} rx={6} fill="url(#ln-cloth)" />
      <circle cx={70} cy={135} r={28} fill="currentColor" opacity={0.85} />
      <line x1={96} y1={160} x2={200} y2={164} stroke="currentColor" strokeWidth={34} strokeLinecap="round" opacity={0.85} />
      <line x1={196} y1={160} x2={330} y2={110} stroke="currentColor" strokeWidth={16} strokeLinecap="round" opacity={0.85} />
      <g className="lnk-pend-ball"><circle cx={66} cy={294} r={12} fill="url(#ln-g-white)" /></g>
      <g className="lnk-pend-cue"><polygon points="84,292 600,288 600,300 84,296" fill="url(#ln-ash)" /><polygon points="330,290 600,288 600,300 330,298" fill="url(#ln-ebony)" /></g>
      <g className="lnk-pend-arm">
        <line x1={330} y1={110} x2={330} y2={286} stroke="currentColor" strokeWidth={14} strokeLinecap="round" opacity={0.9} />
        <circle cx={330} cy={292} r={12} fill={SKIN} />
      </g>
      <circle cx={330} cy={110} r={9} fill="#FFD60A" />
      <g fontSize={16}>
        <Callout x={250} y={140} tx={190} ty={60} a="middle" t="Shoulder and upper arm stay still" />
        <Callout x={336} y={106} tx={390} ty={80} t="Elbow: the hinge" />
        <Callout x={336} y={220} tx={400} ty={215} t="Only the forearm swings" />
        <text x={400} y={360} fontSize={16} fill="currentColor">Back · pause · smoothly through · stay down</text>
      </g>
    </Art>
  );
}

/* ---------------- Equipment ---------------- */
export function CueAnatomy() {
  const y = 95; const x0 = 30; const x1 = 966;
  const half = (x: number) => 4.8 + ((x - x0) / (x1 - x0)) * 9.4;
  const seg = (a: number, b: number, fill: string) => <polygon points={`${a},${y - half(a)} ${b},${y - half(b)} ${b},${y + half(b)} ${a},${y + half(a)}`} fill={fill} />;
  return (
    <Art view="0 0 1000 200" label="Parts of a snooker cue: tip, ferrule, shaft, joint, butt and bumper">
      {seg(30, 40, '#3E7BD6')}{seg(40, 56, '#E9DCC2')}{seg(56, 560, 'url(#ln-ash)')}{seg(560, 574, '#C9A227')}{seg(574, 950, 'url(#ln-ebony)')}{seg(950, 966, '#111')}
      <path d={`M780 ${y - half(780)}L612 ${y}L780 ${y + half(780)}Z`} fill="url(#ln-ash)" opacity={0.9} />
      <g>
        <Callout s={21} x={35} y={y - 6} tx={35} ty={40} t="Tip (9–10 mm)" />
        <Callout s={21} x={48} y={y + 7} tx={60} ty={160} t="Ferrule" />
        <Callout s={21} x={300} y={y - 8} tx={300} ty={40} a="middle" t="Shaft (ash or maple)" />
        <Callout s={21} x={567} y={y + 12} tx={567} ty={160} a="middle" t="Joint (two-piece cues)" />
        <Callout s={21} x={800} y={y - 12} tx={800} ty={40} a="middle" t="Butt" />
        <Callout s={21} x={958} y={y + 14} tx={958} ty={160} a="end" t="Bumper" />
      </g>
    </Art>
  );
}

export function Rests() {
  const stick = (x: number, top: number) => <line x1={x} y1={top} x2={x} y2={214} stroke="#B08D57" strokeWidth={7} strokeLinecap="round" />;
  const brass = { stroke: '#C9A227', strokeWidth: 7, strokeLinecap: 'round' as const, fill: 'none' };
  const name = (x: number, t: string, sub: string) => (
    <g><text x={x} y={244} textAnchor="middle" fontSize={22} fontWeight={700} fill="currentColor">{t}</text>
      <text x={x} y={268} textAnchor="middle" fontSize={17} fill="currentColor" opacity={0.75}>{sub}</text></g>
  );
  return (
    <Art view="0 0 1000 280" label="The rests: the cross rest, the spider, the swan, the hook rest and the extended rest">
      {stick(100, 118)}<g {...brass}><line x1={74} y1={62} x2={126} y2={118} /><line x1={126} y1={62} x2={74} y2={118} /></g>
      {name(100, 'Rest (cross)', 'everyday long shots')}
      {stick(300, 110)}<g {...brass}><path d="M246 150L272 64H328L354 150" /><path d="M280 64v-10M300 64v-10M320 64v-10" /></g>
      {name(300, 'Spider', 'cue up and over a ball')}
      {stick(500, 150)}<g {...brass}><path d="M500 150C500 90 480 60 440 56" /><path d="M440 56l-14-10M440 56l-14 10" /></g>
      {name(500, 'Swan', 'reaching over several balls')}
      {stick(700, 112)}<g {...brass}><path d="M700 112V84C700 60 676 58 664 70" /><line x1={688} y1={84} x2={712} y2={84} /></g>
      {name(700, 'Hook rest', 'curving round a ball')}
      {stick(900, 60)}<rect x={893} y={150} width={14} height={50} rx={4} fill="#6B4A2A" />
      <g {...brass}><line x1={878} y1={22} x2={922} y2={66} /><line x1={922} y1={22} x2={878} y2={66} /></g>
      {name(900, 'Extended rest', 'with a cue extension')}
    </Art>
  );
}

/* ---------------- Explainers ---------------- */
const VALUES: { c: BallColor; v: string; n: string }[] = [
  { c: 'white', v: '', n: 'Cue ball' }, { c: 'red', v: '1', n: 'Red ×15' }, { c: 'yellow', v: '2', n: 'Yellow' }, { c: 'green', v: '3', n: 'Green' },
  { c: 'brown', v: '4', n: 'Brown' }, { c: 'blue', v: '5', n: 'Blue' }, { c: 'pink', v: '6', n: 'Pink' }, { c: 'black', v: '7', n: 'Black' },
];
export function BallValues() {
  const css = `.lnk-drop{animation:lnk-drop .9s cubic-bezier(.3,1.5,.5,1) both}@keyframes lnk-drop{0%{transform:translateY(-70px);opacity:0}60%{opacity:1}100%{transform:none;opacity:1}}`;
  return (
    <Art view="0 0 1000 220" label="Ball values: red 1, yellow 2, green 3, brown 4, blue 5, pink 6, black 7; the white cue ball has no value" css={css}>
      {VALUES.map((b, i) => {
        const x = 64 + i * 124;
        return (
          <g key={b.c}>
            <g className="lnk-drop" style={{ animationDelay: `${i * 0.1}s` }}><Ball c={b.c} x={x} y={100} r={40} text={b.v || undefined} /></g>
            <text x={x} y={180} textAnchor="middle" fontSize={21} fontWeight={650} fill="currentColor">{b.n}</text>
            <text x={x} y={206} textAnchor="middle" fontSize={17} fill="currentColor" opacity={0.7}>{b.v ? `${b.v} point${b.v === '1' ? '' : 's'}` : 'strike only this'}</text>
          </g>
        );
      })}
    </Art>
  );
}

export function Racks() {
  const panel = (cx: number, rows: number, title: string, max: string) => {
    const r = 15; const dx = r * Math.sqrt(3) + 1.5;
    const pts = rack(rows, r, cx - ((rows - 1) * dx) / 2, 120);
    return (
      <g key={cx}>
        {cloth(cx - 150, 30, 300, 180)}
        {pts.map(([x, y], i) => <Ball key={i} c="red" x={x} y={y} r={r} />)}
        <Ball c="pink" x={cx - ((rows - 1) * dx) / 2 - 2 * r - 6} y={120} r={r} />
        <text x={cx} y={250} textAnchor="middle" fontSize={26} fontWeight={700} fill="currentColor">{title}</text>
        <text x={cx} y={280} textAnchor="middle" fontSize={20} fill="currentColor" opacity={0.75}>{max}</text>
      </g>
    );
  };
  return (
    <Art view="0 0 1000 295" label="Reds at the start of a frame in standard, ten-red and six-red snooker">
      {panel(170, 5, '15 reds', 'maximum break 147')}{panel(500, 4, '10 reds', 'maximum break 107')}{panel(830, 3, '6 reds', 'maximum break 75')}
    </Art>
  );
}

export function Fractions() {
  const items = [
    { n: 'Full ball', a: '0°', o: 0 }, { n: '¾ ball', a: '≈ 14°', o: 0.5 }, { n: '½ ball', a: '30°', o: 1 },
    { n: '¼ ball', a: '≈ 49°', o: 1.5 }, { n: 'Thin', a: '70°+', o: 1.85 },
  ];
  return (
    <Art view="0 0 1000 250" label="Ball fractions from the cue ball's point of view: full ball, three-quarter, half, quarter and thin, with their cut angles">
      {items.map((it, i) => {
        const cx = 100 + i * 200; const r = 44;
        return (
          <g key={it.n}>
            <Ball c="red" x={cx} y={100} r={r} />
            <circle cx={cx - it.o * r} cy={100} r={r} fill="#fff" fillOpacity={0.55} stroke="#fff" strokeWidth={2} />
            <text x={cx} y={186} textAnchor="middle" fontSize={19} fontWeight={700} fill="currentColor">{it.n}</text>
            <text x={cx} y={212} textAnchor="middle" fontSize={16} fill="currentColor" opacity={0.75}>cut {it.a}</text>
          </g>
        );
      })}
    </Art>
  );
}

export function CueBallMap() {
  const cx = 160; const cy = 160; const r = 150;
  const pts: { p: Pt; c: string; t: string }[] = [
    { p: [cx, cy - 0.5 * r], c: '#5BE584', t: 'Top: the cue ball follows through' },
    { p: [cx, cy], c: '#FFFFFF', t: 'Centre: rolls naturally' },
    { p: [cx, cy + 0.17 * r], c: '#6CB6FF', t: 'Just below centre: stun' },
    { p: [cx, cy + 0.5 * r], c: '#FF7AA2', t: 'Low: screw, it comes back' },
    { p: [cx - 0.5 * r, cy], c: '#FFD60A', t: 'Left or right: side spin' },
  ];
  return (
    <div className="ln-ballmap">
      <Art view="0 0 320 320" className="ln-ballmap-ball" label="Where to strike the cue ball: top for follow, centre for a natural roll, just below centre for stun, low for screw, left or right for side; the outer ring is the miscue zone">
        <circle cx={cx} cy={cy} r={r} fill="url(#ln-g-white)" />
        <path d={`M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0ZM${cx - 0.62 * r} ${cy}a${0.62 * r} ${0.62 * r} 0 1 1 ${1.24 * r} 0a${0.62 * r} ${0.62 * r} 0 1 1 ${-1.24 * r} 0Z`} fill="#FF453A" fillOpacity={0.22} fillRule="evenodd" />
        <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke="rgba(0,0,0,.18)" /><line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke="rgba(0,0,0,.18)" />
        <circle cx={cx} cy={cy} r={0.2 * r} fill="none" stroke="rgba(0,0,0,.45)" strokeDasharray="5 4" strokeWidth={2} />
        <circle cx={cx + 0.5 * r} cy={cy} r={11} fill="#FFD60A" stroke="#222" strokeWidth={2} />
        {pts.map((p, i) => <circle key={i} cx={p.p[0]} cy={p.p[1]} r={11} fill={p.c} stroke="#222" strokeWidth={2} className={i === 0 ? 'ln-pulse' : undefined} />)}
      </Art>
      <ul className="ln-ballmap-key" aria-hidden="true">
        {pts.map((p) => <li key={p.t}><i style={{ background: p.c }} />{p.t}</li>)}
        <li><i className="is-zone" />Outer ring: miscue zone</li>
        <li className="is-note"><i className="is-tip" />Dashed circle: the size of your tip</li>
      </ul>
    </div>
  );
}

export function Pockets() {
  return (
    <Art view="0 0 1000 400" label="Corner pockets accept balls running along the cushion; middle pockets reject balls that arrive at too sharp an angle">
      {/* corner */}
      {cloth(20, 20, 440, 340)}
      <path d="M20 20H460V72H150L72 150V360H20Z" fill="#0A4A2A" />
      <circle cx={60} cy={60} r={58} fill="url(#ln-pocket)" />
      <circle cx={380} cy={96} r={22} fill="url(#ln-g-red)" />
      <line x1={356} y1={96} x2={128} y2={96} stroke="#5BE584" strokeWidth={4} strokeDasharray="12 8" markerEnd="url(#ln-ah-g)" />
      <circle cx={330} cy={300} r={22} fill="url(#ln-g-red)" />
      <line x1={312} y1={282} x2={140} y2={110} stroke="#5BE584" strokeWidth={4} strokeDasharray="12 8" markerEnd="url(#ln-ah-g)" />
      <text x={240} y={140} textAnchor="middle" fontSize={17} fill="#fff" fontWeight={600}>Along the cushion: it drops</text>
      <text x={250} y={340} textAnchor="middle" fontSize={17} fill="#fff" fontWeight={600}>Straight at the pocket: widest target</text>
      {/* middle */}
      {cloth(540, 20, 440, 340)}
      <path d="M540 20H980V72H806L790 88H710L694 72H540Z" fill="#0A4A2A" />
      <circle cx={750} cy={50} r={52} fill="url(#ln-pocket)" />
      <circle cx={750} cy={300} r={22} fill="url(#ln-g-red)" />
      <line x1={750} y1={276} x2={750} y2={104} stroke="#5BE584" strokeWidth={4} strokeDasharray="12 8" markerEnd="url(#ln-ah-g)" />
      <circle cx={600} cy={160} r={22} fill="url(#ln-g-red)" />
      <line x1={622} y1={150} x2={790} y2={96} stroke="#FF6B61" strokeWidth={4} strokeDasharray="12 8" markerEnd="url(#ln-ah-r)" />
      <text x={760} y={340} textAnchor="middle" fontSize={17} fill="#fff" fontWeight={600}>Straight on: easy</text>
      <text x={870} y={205} textAnchor="middle" fontSize={18} fill="#FF9A92" fontWeight={600}><tspan x={870}>Too sharp:</tspan><tspan x={870} dy={22}>the far jaw rejects it</tspan></text>
    </Art>
  );
}

export function ShotClock() {
  const css = `.lnk-clock{animation:lnk-clock 15s linear infinite}@keyframes lnk-clock{from{stroke-dashoffset:0}to{stroke-dashoffset:1}}`;
  return (
    <Art view="0 0 640 260" label="The Shoot Out shot clock: 15 seconds a shot in the first five minutes, 10 seconds in the last five" css={css}>
      <circle cx={130} cy={130} r={92} fill="none" stroke="currentColor" strokeOpacity={0.15} strokeWidth={18} />
      <circle className="lnk-clock" cx={130} cy={130} r={92} fill="none" stroke="#FF453A" strokeWidth={18} strokeLinecap="round" pathLength={1} strokeDasharray="1" transform="rotate(-90 130 130)" />
      <text x={130} y={142} textAnchor="middle" fontSize={40} fontWeight={800} fill="currentColor">15 s</text>
      <g fontSize={19} fill="currentColor">
        <text x={270} y={70} fontWeight={700}>One frame, 10 minutes</text>
        <text x={270} y={110}>First 5 minutes: 15 seconds a shot</text>
        <text x={270} y={145}>Last 5 minutes: 10 seconds a shot</text>
        <text x={270} y={180}>Every shot: pot a ball or hit a cushion</text>
        <text x={270} y={215}>Any foul: ball in hand anywhere</text>
      </g>
    </Art>
  );
}

export function DoublesOrder() {
  const players: { x: number; y: number; t: string; team: 'A' | 'B' }[] = [
    { x: 110, y: 64, t: 'A1', team: 'A' }, { x: 530, y: 64, t: 'B1', team: 'B' }, { x: 530, y: 236, t: 'A2', team: 'A' }, { x: 110, y: 236, t: 'B2', team: 'B' },
  ];
  const css = `.lnk-turn{animation:lnk-turn 6s linear infinite;opacity:.25}@keyframes lnk-turn{0%,22%{opacity:1}26%,100%{opacity:.25}}`;
  return (
    <Art view="0 0 640 300" label="Doubles: the four players take turns in a fixed order, A1, B1, A2, B2, then back to A1" css={css}>
      {cloth(190, 90, 260, 120, 12)}
      <g stroke="currentColor" strokeOpacity={0.6} strokeWidth={3} fill="none">
        <line x1={160} y1={64} x2={478} y2={64} markerEnd="url(#ln-ah-w)" /><line x1={530} y1={112} x2={530} y2={188} markerEnd="url(#ln-ah-w)" />
        <line x1={480} y1={236} x2={162} y2={236} markerEnd="url(#ln-ah-w)" /><line x1={110} y1={188} x2={110} y2={112} markerEnd="url(#ln-ah-w)" />
      </g>
      {players.map((p, i) => (
        <g key={p.t}>
          <circle cx={p.x} cy={p.y} r={34} fill={p.team === 'A' ? '#30D158' : '#4DA3FF'} fillOpacity={0.25} stroke={p.team === 'A' ? '#30D158' : '#4DA3FF'} strokeWidth={3} />
          <circle className="lnk-turn" style={{ animationDelay: `${i * 1.5}s` }} cx={p.x} cy={p.y} r={44} fill="none" stroke="#FFD60A" strokeWidth={4} />
          <text x={p.x} y={p.y + 7} textAnchor="middle" fontSize={20} fontWeight={800} fill="currentColor">{p.t}</text>
        </g>
      ))}
      <text x={320} y={156} textAnchor="middle" fontSize={16} fill="#fff" fontWeight={600}>Fixed order</text>
      <text x={110} y={290} textAnchor="middle" fontSize={15} fill="currentColor">Team A: A1, A2</text>
      <text x={530} y={290} textAnchor="middle" fontSize={15} fill="currentColor">Team B: B1, B2</text>
    </Art>
  );
}

/* ---------------- Foul icons ---------------- */
const X = ({ x, y }: { x: number; y: number }) => (
  <g stroke="#FF453A" strokeWidth={4} strokeLinecap="round"><line x1={x - 7} y1={y - 7} x2={x + 7} y2={y + 7} /><line x1={x + 7} y1={y - 7} x2={x - 7} y2={y + 7} /></g>
);
const B = (c: BallColor, x: number, y: number, r = 9) => <Ball c={c} x={x} y={y} r={r} />;
const path = (d: string, c = '#fff') => <path d={d} fill="none" stroke={c} strokeWidth={2.5} strokeDasharray="6 4" strokeLinecap="round" markerEnd="url(#ln-ah-w)" />;
const FOULS: { t: string; art: ReactNode }[] = [
  { t: 'Potting the cue ball (in-off)', art: <>{<circle cx={98} cy={20} r={15} fill="url(#ln-pocket)" />}{path('M24 74L80 34')}{B('white', 88, 28)}</> },
  { t: 'Missing every ball', art: <>{B('red', 62, 26)}{B('red', 62, 66)}{path('M18 46H100')}{B('white', 14, 46)}<X x={108} y={46} /></> },
  { t: 'Hitting the wrong ball first', art: <>{B('red', 96, 24)}{B('blue', 70, 60)}{path('M18 72L58 62')}{B('white', 14, 74)}<X x={86} y={48} /></> },
  { t: 'Potting a ball that isn’t on', art: <>{<circle cx={98} cy={20} r={15} fill="url(#ln-pocket)" />}{path('M46 64L84 32')}{B('blue', 40, 68)}{B('red', 24, 30)}<X x={70} y={22} /></> },
  { t: 'Touching a ball (hand, clothes, cue)', art: <>{B('red', 70, 56)}<rect x={20} y={36} width={46} height={14} rx={7} fill={SKIN} transform="rotate(20 43 43)" /><X x={92} y={30} /></> },
  { t: 'Push stroke', art: <><polygon points="0,43 44,45 44,49 0,51" fill="url(#ln-ash)" />{B('white', 53, 47)}{B('red', 71, 47)}<X x={96} y={30} /></> },
  { t: 'Jump shot', art: <>{B('red', 64, 66)}<path d="M16 66Q64 -6 108 66" fill="none" stroke="#fff" strokeWidth={2.5} strokeDasharray="6 4" markerEnd="url(#ln-ah-w)" />{B('white', 64, 30)}<X x={100} y={24} /></> },
  { t: 'Both feet off the floor', art: <><line x1={10} y1={80} x2={110} y2={80} stroke="currentColor" strokeWidth={3} /><path d="M40 58h38c6 0 8 8 2 10H40z" fill="currentColor" /><path d="M60 50V24" stroke="#FFD60A" strokeWidth={3} markerEnd="url(#ln-ah-y)" /></> },
  { t: 'Forcing a ball off the table', art: <><rect x={10} y={50} width={80} height={10} rx={3} fill="url(#ln-wood)" /><path d="M40 44Q80 0 108 40" fill="none" stroke="#fff" strokeWidth={2.5} strokeDasharray="6 4" markerEnd="url(#ln-ah-w)" />{B('red', 72, 16)}</> },
  { t: 'Playing before the balls stop', art: <>{B('red', 80, 40)}<g stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.8}><line x1={52} y1={34} x2={64} y2={34} /><line x1={46} y1={42} x2={62} y2={42} /><line x1={52} y1={50} x2={64} y2={50} /></g>{B('white', 24, 66)}</> },
  { t: 'Hitting the cue ball twice', art: <><polygon points="0,43 40,45 40,49 0,51" fill="url(#ln-ash)" />{B('white', 58, 47)}<text x={60} y={22} fontSize={18} fontWeight={800} fill="#FFD60A" textAnchor="middle">1·2</text></> },
  { t: 'Ball in hand played from outside the D', art: <><path d="M60 14A34 34 0 0 0 60 82" fill="none" stroke="#fff" strokeWidth={2.5} /><line x1={60} y1={8} x2={60} y2={88} stroke="#fff" strokeWidth={2.5} />{B('white', 86, 48)}<X x={104} y={24} /></> },
];
export function FoulIcons() {
  return (
    <div className="ln-icons" role="list">
      {FOULS.map((f) => (
        <div key={f.t} role="listitem" className="ln-icon">
          <svg viewBox="0 0 120 90" aria-hidden="true">{cloth(0, 0, 120, 90, 12)}{f.art}</svg>
          <span>{f.t}</span>
        </div>
      ))}
    </div>
  );
}
