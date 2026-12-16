# 01 · Information architecture

Status: **Approved 11 Dec 2026** · Default language: English (`en`) — changed from Hindi on 16 Dec 2026

## 1. URL scheme and languages

Every public page lives under a language prefix, so each language has its own
indexable URL with `hreflang` alternates.

| Language | Prefix | Script / font |
|---|---|---|
| English (default) | `/en/` | Latin · Inter / Playfair Display |
| Hindi | `/hi/` | Devanagari · Noto Sans/Serif Devanagari |
| Marathi | `/mr/` | Devanagari |
| Tamil | `/ta/` | Noto Sans Tamil |
| Telugu | `/te/` | Noto Sans Telugu |
| Bengali | `/bn/` | Noto Sans Bengali |
| Kannada | `/kn/` | Noto Sans Kannada |
| Malayalam | `/ml/` | Noto Sans Malayalam |
| Gujarati | `/gu/` | Noto Sans Gujarati |
| Punjabi | `/pa/` | Noto Sans Gurmukhi |

- `/` redirects to the visitor's saved language, otherwise `/hi/`. No silent
  geo/IP-based switching; the language switcher is always visible.
- `x-default` hreflang points to `/hi/`.
- Original-language text is always one click away ("View original" toggle,
  marked up with its own `lang` attribute).

## 2. Sitemap

```
/{lang}/
├── registration/                         ★ primary tab (first, highlighted)
│   ├── ?region=&level=&category=&state=&status=&month=&sort=deadline
│   ├── print/                            print / PDF view of current filters
│   └── {window-id}.ics                   add-to-calendar file
├── (home)                                live highlights · closing soon · top stories
├── news/
│   ├── india/  global/  results/  rankings/  opinion/
│   └── story/{cluster-id}/               one story, "Reported by N sources"
├── social/?platform=x|instagram|facebook|youtube|reddit
├── calendar/?view=month|list|timeline&region=india|global
├── tournaments/{slug}/                   ★ one SEO page per tournament:
│                                           dates, entry windows, results, news, videos
├── players/{slug}/                       (Phase 2+, Indian players first)
├── live/                                 official live scores & results
├── shop/
│   ├── {category}/                       cues, cases, tables, balls, chalk-tips, cloth,
│   │                                     rests-extensions, gloves, lights, apparel,
│   │                                     books-training, club-equipment, second-hand
│   ├── product/{slug}/                   price comparison across stores
│   └── guides/{slug}/                    buying guides
├── videos/
├── sources/                              Sources & Methodology: every source,
│                                         health status, how data is verified
├── search/?q=
├── alerts/                               manage push / email / WhatsApp reminders
└── about/  corrections/  privacy/  affiliate-disclosure/  accessibility/

/admin/ (English UI, staff only, not indexed)
├── review/registrations/                 queue: detected → verify / reject
├── review/changes/                       daily re-check diffs
├── review/translations/                  low-confidence translations
├── sources/                              source manager (config + manual URL check)
├── health/                               last fetch per source, errors, gaps
├── links/                                broken-link checker
├── glossary/                             snooker terms & player names per language
├── shop/                                 products, offers, retailers
└── audit/                                registration edit history
```

## 3. Navigation

**Desktop (≥ 1024px):** mahogany header · brand · global search · language
switcher · light/dark toggle · alerts bell. Tab row below, in the spec's order:

1. **Registration** (brass pill, always first) · 2. Home · 3. News · 4. Social ·
5. Calendar · 6. Live · 7. Shop · 8. Videos · 9. Sources & Methodology

The cue-ball indicator rolls to the active tab (static dot with reduced motion).

**Mobile (< 768px), proposed:** nine tabs don't fit, so a fixed bottom bar with
five 56px targets: **Registration · Home · News · Live · More** (More opens
Social, Calendar, Shop, Videos, Sources, Search, Alerts, Settings). The top bar
keeps the language switcher and search. Registration stays first and brass on
every screen size.

## 4. Page specs (summary)

| Page | Key content | Data | Refresh |
|---|---|---|---|
| Registration | One scoreboard card/table row per entry window; filters; sort by deadline; countdown; status chip; official Register button; related news; source badge; verified/pending badge; .ics / Google Calendar; reminder; WhatsApp share; print view | `public_registration` view | ISR 5 min + on admin verify |
| Home | Live now strip · "Closing soon" (≤ 15 days) · top story clusters India/Global · next events | matches, windows, clusters | 1–5 min |
| News | Story clusters, India first; tabs India / Global / Results / Transfers & Rankings / Opinion | `items` + `story_clusters` | 5 min |
| Story | Lead headline, system-written summary, all reporting sources with links | cluster | 5 min |
| Social | Official embeds only, filter by platform | `items` (type social_post) | 15 min |
| Calendar | Month, list, timeline; India/Global; links to tournament pages | `tournaments` | daily + on verify |
| Tournament | Dates, venue, organiser, entry windows, draw/results, news, videos; Event JSON-LD | tournaments + joins | 5 min (live: 30 s) |
| Live | Official live scores only; `aria-live="polite"` updates; link to official live page | `matches` | 30 s during play |
| Shop | Categories, filters (budget ₹, skill level), price comparison, stock, "Price last checked", affiliate disclosure | `products`, `offers` | daily |
| Videos | Official YouTube embeds with captions on by default where available | `items` (type video) | 30 min |
| Sources & Methodology | Every source with badge, kind, region, last fetch, status; how verification works; corrections policy | `sources`, `fetch_runs` | live |

## 5. Every visible item carries a source badge

```
[favicon] Source name · Published {original time} · Last checked {time} · View original ↗
          + Verified by admin on {date}  |  Pending re-check  |  Unverified
          + "Machine translated" when the text shown is a translation
```

Missing values are shown as "Unverified" / "Publish time unknown", never guessed.

## 6. Ingestion pipeline (overview)

```mermaid
flowchart LR
  S[sources table<br/>config/sources.yaml] --> F[Fetchers<br/>RSS · APIs · official pages<br/>5–15 min, faster when live]
  F --> N[Normalise<br/>title · summary · url · source · lang · times · region · type]
  N --> D[Deduplicate<br/>canonical URL + title similarity]
  D --> C[Classify<br/>snooker vs pool/billiards noise<br/>tournament · player · region]
  C --> T[Translate<br/>glossary · cache · confidence]
  T -->|confidence low| R1[Translation review]
  T --> P[(PostgreSQL)]
  F -->|entry window found on official page| Q[Registration review queue]
  Q -->|admin verifies| P
  P --> W[Next.js pages + Meilisearch]
  G[Daily gap monitor<br/>vs official calendars/results] --> A[Admin alerts + health dashboard]
  P --> G
```

## 7. Decisions (approved 11 Dec 2026, items 3–5 as proposed)

1. **Portal name**: **Snooker World** (approved 11 Dec 2026).
2. **"Closing Soon" threshold**: **15 days** before the deadline (approved;
   stored in `site_settings` so an admin can change it).
3. **Translation provider**: proposed Bhashini or IndicTrans2 for Indian
   languages, with Google Cloud Translation as fallback; every output passes
   through the glossary and gets a confidence score. Needs a short quality
   test on real snooker headlines before committing.
4. **Mobile bottom bar** contents as proposed in section 3.
5. **Verified by admin/auto**: proposed rule: an entry goes live only after an
   admin verifies it. The daily automatic re-check then shows "Auto re-checked
   {time}". If anything changes, the entry stays visible with a "Pending
   re-check" badge until an admin reviews it, so nobody loses a deadline.

## 8. Constraints to plan around (not blockers)

- **X API** access is paid and its tiers change often; confirm current pricing
  before Phase 3. Without it, X can use official embeds of hand-picked posts.
- **Instagram/Facebook** embeds and Graph API access need a Meta app with app
  review; hashtag search is limited to business accounts.
- **Reddit** API has its own terms for commercial use; check them before Phase 3.
- **Live scores** from official bodies may be licensed data. If we can't get
  a licence or a public feed, the Live tab shows the official scores page as a
  link-out rather than scraping.
- **WhatsApp alerts** need the WhatsApp Business Platform, pre-approved message
  templates and explicit opt-in, and Meta charges for template messages
  (check current India rates before Phase 1 alerts go live).
- **3D hero vs. Lighthouse ≥ 90**: the Three.js table is loaded only after the
  page is interactive (and skipped on slow connections and with reduced motion).
  A lightweight static poster renders first.
- **Summaries** are system-written from the headline and feed description only.
  A validation step rejects any summary that contains a number, date or name
  not present in the source text, to keep to the accuracy-first rule.
