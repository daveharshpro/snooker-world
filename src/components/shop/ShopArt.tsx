import type { Art } from '@/lib/shop';

/** Original drawings for shop cards: one per part, on a baize background. Decorative only. */
export function ShopArt({ art, bare }: { art: Art; bare?: boolean }) {
  return (
    <svg className="shop-art" viewBox="0 0 320 140" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`baize-${art}`} cx="50%" cy="35%" r="80%">
          <stop offset="0" stopColor="#1a8a5a" />
          <stop offset="1" stopColor="#06261a" />
        </radialGradient>
        <radialGradient id="shine" cx="35%" cy="30%" r="65%">
          <stop offset="0" stopColor="#fff" stopOpacity=".75" />
          <stop offset=".35" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="wood" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8a5530" />
          <stop offset="1" stopColor="#4a2a14" />
        </linearGradient>
        <linearGradient id="beam" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff7d6" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff7d6" stopOpacity="0" />
        </linearGradient>
      </defs>
      {!bare && <rect width="320" height="140" fill={`url(#baize-${art})`} />}
      {DRAW[art]}
    </svg>
  );
}

const Ball = ({ x, y, r = 11, c }: { x: number; y: number; r?: number; c: string }) => (
  <g>
    <ellipse cx={x + 2} cy={y + r * 0.85} rx={r * 0.9} ry={r * 0.3} fill="#000" opacity=".35" />
    <circle cx={x} cy={y} r={r} fill={c} />
    <circle cx={x} cy={y} r={r} fill="url(#shine)" />
  </g>
);

const RED = '#d7262b', YEL = '#f3c623', GRN = '#14804a', BRN = '#7a4a26', BLU = '#1f5fd1', PNK = '#ef7fa6', BLK = '#151515', WHT = '#f4f1e6';

const DRAW: Record<Art, React.ReactNode> = {
  table: (
    <g>
      <rect x="58" y="30" width="204" height="84" rx="10" fill="url(#wood)" />
      <rect x="70" y="40" width="180" height="64" rx="4" fill="#127a4c" />
      {[[70, 40], [160, 40], [250, 40], [70, 104], [160, 104], [250, 104]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="5.5" fill="#0a0a0a" />)}
      <line x1="104" y1="42" x2="104" y2="102" stroke="#fff" strokeOpacity=".35" />
      <path d="M104 60a12 12 0 0 0 0 24" fill="none" stroke="#fff" strokeOpacity=".35" />
      <Ball x={200} y={66} r={4} c={RED} /><Ball x={207} y={70} r={4} c={RED} /><Ball x={207} y={62} r={4} c={RED} /><Ball x={214} y={74} r={4} c={RED} /><Ball x={214} y={66} r={4} c={RED} /><Ball x={214} y={58} r={4} c={RED} />
      <Ball x={190} y={72} r={4} c={PNK} /><Ball x={236} y={72} r={4} c={BLK} /><Ball x={160} y={72} r={4} c={BLU} /><Ball x={96} y={78} r={4} c={WHT} />
      <rect x="66" y="114" width="10" height="16" fill="#3b2110" /><rect x="244" y="114" width="10" height="16" fill="#3b2110" />
    </g>
  ),
  cue: (
    <g>
      <g transform="rotate(-14 160 70)">
        <rect x="20" y="64" width="210" height="9" rx="4.5" fill="#d9b37a" />
        <rect x="20" y="63" width="96" height="11" rx="5.5" fill="url(#wood)" />
        <path d="M70 63l46 0-4 11-42 0z" fill="#2a160a" opacity=".5" />
        <rect x="228" y="65" width="70" height="7" rx="3.5" fill="#e8cf9e" />
        <rect x="294" y="65" width="6" height="7" rx="1.5" fill="#f4f1e6" />
        <rect x="299" y="65.5" width="4" height="6" rx="2" fill="#2c66c9" />
      </g>
      <Ball x={258} y={112} r={13} c={WHT} />
    </g>
  ),
  balls: (
    <g>
      {[[120, 56], [138, 46], [138, 66], [156, 36], [156, 56], [156, 76], [174, 46], [174, 66], [174, 86], [174, 26]].map(([x, y], i) => <Ball key={i} x={x} y={y + 14} r={10} c={RED} />)}
      <Ball x={72} y={92} c={YEL} /><Ball x={96} y={104} c={GRN} /><Ball x={226} y={92} c={BRN} /><Ball x={250} y={74} c={BLU} /><Ball x={262} y={104} c={PNK} /><Ball x={214} y={116} c={BLK} /><Ball x={46} y={112} c={WHT} />
    </g>
  ),
  cloth: (
    <g>
      <path d="M40 26h190l50 30v58H40z" fill="#0f7a49" />
      <path d="M230 26l50 30h-50z" fill="#0a5a35" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={40} y1={34 + i * 7} x2={280} y2={34 + i * 7} stroke="#fff" strokeOpacity=".05" />)}
      <path d="M40 114c40-8 70 8 110 0s70-8 130 0v8H40z" fill="#0b6a3f" />
      <rect x="58" y="44" width="60" height="16" rx="3" fill="#f4f1e6" opacity=".9" />
      <rect x="64" y="50" width="48" height="4" rx="2" fill="#0b6a3f" opacity=".6" />
    </g>
  ),
  chalk: (
    <g>
      <g transform="translate(96 40)">
        <path d="M0 18l34-14 34 14v44l-34 14-34-14z" fill="#2c66c9" />
        <path d="M0 18l34 14 34-14-34-14z" fill="#5d8fe6" />
        <path d="M34 32v44" stroke="#163d85" />
        <ellipse cx="34" cy="18" rx="14" ry="6" fill="#163d85" opacity=".6" />
      </g>
      <g transform="translate(196 44)">
        <rect x="0" y="22" width="34" height="34" rx="4" fill="#e8cf9e" />
        <rect x="2" y="10" width="30" height="14" rx="2" fill="#f4f1e6" />
        <ellipse cx="17" cy="10" rx="15" ry="6" fill="#2b2b2b" />
        <ellipse cx="17" cy="8" rx="13" ry="4.5" fill="#3d3d3d" />
      </g>
    </g>
  ),
  light: (
    <g>
      <line x1="110" y1="0" x2="110" y2="20" stroke="#222" strokeWidth="2" /><line x1="210" y1="0" x2="210" y2="20" stroke="#222" strokeWidth="2" />
      <rect x="60" y="20" width="200" height="16" rx="4" fill="#1c1c1c" />
      <rect x="66" y="34" width="188" height="4" rx="2" fill="#fff6cf" />
      <path d="M66 38h188l40 102H26z" fill="url(#beam)" />
      <rect x="40" y="108" width="240" height="32" fill="#127a4c" opacity=".8" />
      <Ball x={140} y={118} r={7} c={RED} /><Ball x={176} y={122} r={7} c={YEL} />
    </g>
  ),
  rest: (
    <g>
      <rect x="30" y="76" width="200" height="6" rx="3" fill="url(#wood)" transform="rotate(-6 130 79)" />
      <g transform="translate(222 46)">
        <path d="M0 32l18-26h28l18 26z" fill="#c9a24a" />
        <path d="M18 6v-6M32 6v-6M46 6v-6" stroke="#c9a24a" strokeWidth="5" strokeLinecap="round" />
        <rect x="26" y="30" width="12" height="20" rx="3" fill="#a07f33" />
      </g>
      <g transform="translate(60 22)">
        <rect x="0" y="0" width="72" height="34" rx="4" fill="#2a160a" />
        <rect x="6" y="6" width="26" height="22" rx="2" fill="#f4f1e6" />
        <rect x="40" y="6" width="26" height="22" rx="2" fill="#f4f1e6" />
        <text x="19" y="23" textAnchor="middle" fontSize="15" fontWeight="700" fill="#14804a" fontFamily="system-ui">47</text>
        <text x="53" y="23" textAnchor="middle" fontSize="15" fontWeight="700" fill="#d7262b" fontFamily="system-ui">12</text>
      </g>
      <g transform="translate(150 98)">
        <rect x="0" y="0" width="60" height="12" rx="4" fill="url(#wood)" />
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x={4 + i * 5.5} y={12} width="3" height="8" fill="#d9c9a0" />)}
      </g>
    </g>
  ),
  carpet: (
    <g>
      <path d="M0 140L60 70h200l60 70z" fill="#3c2a5c" />
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${60 + i * 40} 70L${i * 64} 140`} stroke="#fff" strokeOpacity=".08" />)}
      {[86, 104, 124].map((y) => <line key={y} x1={0} y1={y} x2={320} y2={y} stroke="#fff" strokeOpacity=".06" />)}
      <rect x="0" y="0" width="320" height="70" fill="#0d1f17" />
      <rect x="110" y="56" width="100" height="24" rx="4" fill="url(#wood)" />
      <rect x="116" y="58" width="88" height="14" rx="2" fill="#127a4c" />
      <rect x="116" y="80" width="8" height="18" fill="#3b2110" /><rect x="196" y="80" width="8" height="18" fill="#3b2110" />
    </g>
  ),
  tools: (
    <g>
      <g transform="translate(92 26)">
        <rect x="0" y="40" width="120" height="44" rx="6" fill="url(#wood)" />
        <rect x="8" y="44" width="104" height="12" rx="3" fill="#127a4c" />
      </g>
      <g transform="rotate(-30 200 60)">
        <rect x="150" y="56" width="90" height="10" rx="5" fill="#9aa3ad" />
        <circle cx="244" cy="61" r="13" fill="#9aa3ad" />
        <circle cx="244" cy="61" r="6" fill="#0d3b26" />
      </g>
      <g transform="translate(66 30)">
        <rect x="0" y="0" width="40" height="8" rx="2" fill="#c9a24a" />
        <rect x="8" y="-1" width="24" height="10" rx="2" fill="#7fd1a0" opacity=".8" />
        <circle cx="20" cy="4" r="2.5" fill="#06261a" />
      </g>
    </g>
  ),
  store: (
    <g>
      <rect x="92" y="40" width="136" height="80" rx="8" fill="#0d1f17" opacity=".7" />
      <path d="M86 40h148l-10-20H96z" fill="#d7262b" />
      <path d="M96 20h128v6H96z" fill="#f4f1e6" opacity=".3" />
      <rect x="140" y="80" width="40" height="40" rx="3" fill="#127a4c" />
      <Ball x={118} y={66} r={9} c={RED} /><Ball x={202} y={66} r={9} c={BLU} />
      <path d="M232 100l30 6-6 26-28-4z" fill="#f4f1e6" opacity=".85" />
      <circle cx="240" cy="134" r="4" fill="#ccc" /><circle cx="254" cy="136" r="4" fill="#ccc" />
    </g>
  ),
};
