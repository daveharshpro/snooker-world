// WCAG 2.2 contrast check for every colour pair the design system allows.
// Run: node scripts/contrast-check.mjs  (exits 1 if any allowed pair fails)

// Mirrors design/tokens.css. Glass is translucent, so pane colours are the glass
// blended over the page background.
const mix = (a, b, share) => '#' + [1, 3, 5].map((i) =>
  Math.round(parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('').toUpperCase();

const C = {
  bg: '#07100D', fg: '#F4F7F5', muted: '#A7B4AE', primary: '#30D158', onPrimary: '#03200D', accent: '#5BE584',
  menu: '#18231F',
  lightBg: '#EDF2EF', lightFg: '#0C1511', lightMuted: '#45534C', lightPrimary: '#0A7A3C', lightAccent: '#08662F', white: '#FFFFFF', black: '#000000',
};
C.pane = mix(C.white, C.bg, 0.065);
C.lightPane = mix(C.white, C.lightBg, 0.62);

const balls = { red: '#FF453A', yellow: '#FFD60A', green: '#30D158', brown: '#C79A6B', blue: '#4DA3FF', pink: '#FF6C92', purple: '#C77DFF', grey: '#A1A1AA' };
for (const [name, hex] of Object.entries(balls)) {
  C[`${name}Text`] = mix(hex, C.white, 0.55);
  C[`${name}Chip`] = mix(hex, C.pane, 0.18);
  C[`${name}LightText`] = mix(hex, C.black, 0.40);
  C[`${name}LightChip`] = mix(hex, C.lightPane, 0.18);
}

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

// [foreground, background, use, minimum]  text = 4.5, ui = 3
const pairs = [
  // Dark mode (default)
  ['fg', 'bg', 'Body text, dark mode', 4.5],
  ['muted', 'bg', 'Secondary text, dark mode', 4.5],
  ['fg', 'pane', 'Text on glass cards', 4.5],
  ['muted', 'pane', 'Secondary text on glass cards', 4.5],
  ['fg', 'menu', 'Text in pop-down menus', 4.5],
  ['accent', 'bg', 'Links on the page', 4.5],
  ['accent', 'pane', 'Links on glass cards', 4.5],
  ['onPrimary', 'primary', 'Primary button', 4.5],
  ['bg', 'fg', 'Selected tab / segment', 4.5],
  ...Object.keys(balls).map((n) => [`${n}Text`, `${n}Chip`, `Chip, ${n}, dark`, 4.5]),
  // Light mode
  ['lightFg', 'lightBg', 'Body text, light mode', 4.5],
  ['lightMuted', 'lightBg', 'Secondary text, light mode', 4.5],
  ['lightMuted', 'lightPane', 'Secondary text on light cards', 4.5],
  ['lightAccent', 'lightPane', 'Links, light mode', 4.5],
  ['white', 'lightPrimary', 'Primary button, light mode', 4.5],
  ...Object.keys(balls).map((n) => [`${n}LightText`, `${n}LightChip`, `Chip, ${n}, light`, 4.5]),
];

let fail = 0;
const rows = pairs.map(([f, b, use, min]) => {
  const r = ratio(C[f], C[b]);
  const ok = r >= min;
  if (!ok) fail++;
  return `| ${use} | \`${C[f]}\` on \`${C[b]}\` | ${r.toFixed(2)}:1 | ${min}:1 | ${ok ? 'Pass' : '**FAIL**'} |`;
});
const md = ['| Use | Pair | Ratio | Needs | Result |', '|---|---|---|---|---|', ...rows].join('\n');
console.log(md);
process.exit(fail ? 1 : 0);
