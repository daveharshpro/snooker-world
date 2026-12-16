# Snooker World: India-first snooker portal

**Status:** Phase 0 approved (11 Dec 2026) · **Phase 1, Registration: built and tested** ·
Next: Phase 2, News.

Approved with two changes: the name is **Snooker World**, and "Closing Soon" shows
**15 days** before the deadline (admin-editable).

## What's here

| Path | What it is |
|---|---|
| `src/app/(site)/[lang]/` | Public site in 10 languages (English default): Registration, tournament pages, Home, Sources & Methodology, Alerts, Search; the later tabs are placeholders |
| `src/app/admin/` | Admin: review queue, verify/reject, evidence, translations, sources & approved hosts, audit log, settings |
| `src/app/api/` | `.ics` calendar files, alert confirm/unsubscribe/push |
| `src/lib/` | Database, i18n, formatting, auth, rate limiting, calendar, alerts, translation |
| `src/messages/*.json` | UI text in 10 languages |
| `workers/` | Detection, daily re-check, gap monitor, reminders (BullMQ) |
| `config/sources.yaml` | Source registry with research notes |
| `config/candidates.yaml` | Entries found in research, loaded into the review queue |
| `config/glossary.yaml` | Starter snooker glossary for translation |
| `db/schema.sql`, `db/test_schema.sql` | PostgreSQL schema and its behaviour tests |
| `design/` | Approved design tokens and preview |
| `docs/` | 01 IA · 02 schema · 03 design system · 04 setup & deployment · 05 admin guide |

Quick start: see `docs/04-setup-and-deployment.md`.

## Phase 1 test results (11 Dec 2026)

- **Build:** `next build` and `tsc` pass. All 10 language files have every key and placeholder.
- **Database rules:** 10/10 behaviour tests pass (`db/test_schema.sql`).
- **End-to-end flow** (real browser, fresh database):
  - Verifying is refused until a person has checked the source; held sources need an extra confirmation.
  - Admin verifies → entry appears with the correct status: 12 days out = Closing soon, 49 days out = Open.
  - The Register button goes only to the organiser's approved host.
  - `.ics` file, print view, JSON-LD Event and 11 hreflang links are present.
  - Hand translation shows in Hindi with "View original".
  - The audit log records each step.
- **Workers** (against a local fixture site):
  - Detection queued the entry link and skipped the rest.
  - The re-check ignored a visitor-counter change, flagged a deadline change, and kept the entry public with a "re-checking" badge.
  - The email reminder went out once, in Hindi, with an unsubscribe link.
- **Accessibility:** axe-core (WCAG 2.0–2.2 A/AA) found **0 violations** on 12 public pages × dark/light × desktop/mobile, and on all 8 admin pages. Text at 200% has no sideways scrolling. The first Tab reaches the skip link.

## Real data waiting in the review queue

Researched on 11 Dec 2026 and loaded as **pending review**. Nothing is public until an admin verifies it.

| Entry | Deadline | Fee | Evidence |
|---|---|---|---|
| 2026/27 Q Tour Europe, Event Six (Lochristi, 7–10 Jan 2027) | 23 Dec 2026, 12:00 GMT | £100 | WPBSA SnookerScores event page |
| 2026/27 Q Tour Europe, Event Seven (Sheffield, 11–14 Feb 2027) | 29 Jan 2027, 12:00 GMT | £100 | WPBSA SnookerScores event page |
| National Billiards & Snooker Championships 2026 (Bengaluru, from 20 Dec) | no public entry found | | News report only; find the BSFI/KSBA circular |
| WSF Championships 2027 (Golem, 24 Jan–6 Feb 2027) | entry page not yet published | | News report only |

## Known limits of Phase 1

- **Machine translation:** only Google Cloud Translation is wired in so far. Bhashini/IndicTrans2 come in Phase 2.
  UI text in the 8 languages other than Hindi and English was drafted by Claude and needs a native-speaker review.
- **Alerts:** email, push and WhatsApp are built, but each stays off until its keys are set. WhatsApp also needs Meta-approved templates.
- **Favicons:** source favicons show as initials until the favicon-caching job (Phase 2) runs.
- **Not yet run:** Lighthouse, a full Indic tokenizer test for search (which currently uses PostgreSQL), and the 3D hero. These are Phase 5 polish.
