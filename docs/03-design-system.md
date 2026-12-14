# 03 · Design system: "Night Glass"

> **Redesigned 11 Dec 2026.** The site now uses a dark, iOS-style frosted-glass theme
> with a light variant. [`design/tokens.css`](../design/tokens.css) is the source of truth
> for colours and type, and [`contrast-report.generated.md`](contrast-report.generated.md)
> lists the checked pairs. The "Snooker Club" notes below describe the earlier look
> (baize, mahogany, brass, serif headings) and are kept for reference only.

---

## Earlier design: "The Snooker Club"

Status: **Approved 11 Dec 2026** · Tokens: [`design/tokens.css`](../design/tokens.css) ·
Visual preview: [`design/design-system-preview.html`](../design/design-system-preview.html) ·
Contrast numbers: [`contrast-report.generated.md`](contrast-report.generated.md)
(regenerate with `node scripts/contrast-check.mjs`)

Mood: a snooker hall at night, with a lit baize table, mahogany rails, brass
fittings and scoreboard numerals. Dark mode is the default; light mode is a
"daylight club" variant.

## Colour

| Token | Hex | Use |
|---|---|---|
| Baize Deep | `#06301F` | Page background (dark) |
| Baize | `#0B5D3B` | Cards, surfaces; primary button in light mode |
| Mahogany | `#4A2511` | Header, footer, card frames |
| Brass Gold | `#C9A227` | Accent text, focus ring and primary button: **dark mode only** |
| Cue Ivory | `#F7F3E8` | Text on dark; page background (light) |
| *Added:* Brass Dark | `#7A5C0A` | Accent text in light mode (Brass Gold on Ivory is only 2.18:1) |
| *Added:* Ink | `#10140F` | Body text in light mode |
| *Added:* Muted | `#C9C3B3` / `#55594F` | Secondary text on dark / light |

Ball accents (values chosen in this phase, the spec named only Red):
Red `#C8102E` · Yellow `#F2C200` · Green `#2E9E4F` · Brown `#7B4A2A` ·
Blue `#1F5FBF` · Pink `#E8789C` · Black `#111111`.

| Meaning | Ball | Label always shown |
|---|---|---|
| Open | Green | "Open / खुला" |
| Closing Soon | Red, gently pulsing | "Closing soon / जल्द बंद" |
| Upcoming | Blue | "Upcoming / आगामी" |
| Closed | Black | "Closed / बंद" |
| Unverified | Yellow | "Unverified / असत्यापित" |
| India / Global region | Pink / Brown | "India" / "Global" + state or country |

### What the contrast check changed

All 27 allowed pairs pass (≥ 4.5:1 text, ≥ 3:1 UI). Three changes were needed
to get there:

1. **Ball icons get a 2px ivory ring on dark backgrounds.** Red on Baize Deep
   is 2.46:1 and Blue is 2.38:1, below the 3:1 minimum for UI graphics. The
   ring (13:1) is what makes them visible, including the pulsing
   "Closing Soon" ball.
2. **Light mode never uses Brass Gold for text or focus.** Accent text uses
   Brass Dark (5.63:1) and the focus ring is Baize (7.17:1).
3. **Muted text on Baize cards is at the limit (4.52:1).** It must not get
   any lighter or be put on a translucent panel over the felt texture.

Glass panels use ≥ 82% opaque Baize Deep so text contrast doesn't depend on
what's behind them.

## Typography

| Role | Font | Notes |
|---|---|---|
| Headings (Latin) | Playfair Display 700 | |
| Headings (Devanagari) | **Noto Serif Devanagari 700** (proposed) | Playfair has no Devanagari glyphs; this keeps the classic serif feel in Hindi and Marathi |
| Headings (other Indic) | Noto Sans {script} 600 | No matching serif for every script; sans keeps it consistent |
| Body & UI | Inter + Noto Sans Devanagari/Tamil/Telugu/Bengali/Kannada/Malayalam/Gujarati/Gurmukhi | Fallback stack in `--font-body` |
| Scores, countdowns, fees | Inter with `tabular-nums` | Digits don't jump as countdowns tick |

Base size 17px, line height 1.6 (Indic scripts need the vertical room for
matras), smallest text 15px. Fonts self-hosted via Fontsource with
per-script subsets, so a Hindi page doesn't download Tamil glyphs.

## Components (shown in the preview)

- **Scoreboard registration card**: mahogany frame; a dark score strip with
  countdown, deadline, fee in ₹ and event dates; any unverified field shows a
  yellow "Unverified" chip rather than a value; brass "Register on the official
  site ↗" button; source badge at the foot.
- **Source badge**: favicon · source name · published · last checked ·
  verified/pending · "Machine translated" when relevant · link to the original.
- **News card (story cluster)**: region chip, "Reported by N sources",
  system-written summary, "View original" toggle with the source-language text.
- **Status chips**, **loader** (red ball rolling into a pocket), **focus ring**.
- **Nav**: Registration as a brass pill, first; cue ball rolls under the active tab.
- **Hero**: static table poster; "Break" scatters the balls, which become
  section links. Production swaps in a lazy-loaded Three.js scene.

## Motion

Framer Motion in production. Durations 150 / 280 / 600 ms, easing
`cubic-bezier(.22,.9,.32,1.08)` (a cue ball settling). With
`prefers-reduced-motion`, all motion is removed: the hero shows balls already
in place, the cue-ball indicator jumps, the pulse becomes a static ring.

## Accessibility checks in this phase

- axe-core (WCAG 2.0/2.1/2.2 A and AA rules) on the preview: **0 violations in
  dark mode, 0 in light mode.**
- Skip link, visible focus on every control, 44px minimum targets, `lang` set on
  the page and on every original-language snippet, `aria-current` on the active
  tab, `aria-expanded` on "View original", `role="status"` on the loader.
- Live scores will use `aria-live="polite"`, announcing frame results rather than
  every point.
