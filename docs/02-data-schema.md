# 02 · Data schema

Status: **Approved 11 Dec 2026** · Full DDL: [`db/schema.sql`](../db/schema.sql) ·
Behaviour tests: [`db/test_schema.sql`](../db/test_schema.sql)

PostgreSQL 16, UUID keys, all times stored as `timestamptz` (UTC) and shown in
IST unless the event's own timezone matters.

## How the accuracy rules are built into the database

| Spec rule | Where it is enforced |
|---|---|
| Never guess a date, fee or link | Every such column is nullable. `NULL` renders as **Unverified**. `field_evidence` stores the URL (and a ≤ 300-char excerpt for reviewers) each value was read from. |
| Official URLs verified by hand | `sources.official_needs_manual_check`: an official source can't be active until `url_verified_at` is set by a staff user. |
| Register button links only to the organiser | `official_hosts` lists the approved hosts per organiser; the public view returns `official_register_url` only when the link's host is on that list. Links must be `https://`. |
| Live only after admin verification | `registration_windows` check: status `verified` requires `verified_method = 'admin'`, a staff user and a timestamp. |
| Re-check daily, flag changes | Daily job updates `content_hash`; a trigger moves a verified entry to `changed_needs_review` and clears the verification. It stays visible with a "Pending re-check" badge. |
| Audit trail for registration edits | `audit_log` written by triggers on `registration_windows`, `tournaments` and `official_hosts`; append-only (update/delete raise an error). The app sets `app.actor_id` and `app.reason` per transaction. |
| Status chip can't go stale | Open / Closing Soon / Closed / Upcoming is computed in the `public_registration` view from `now()`, never stored. Closing Soon = 15 days, from `site_settings`. |
| Source tag on everything | `items`, `registration_windows`, `matches`, `offers` all require a `source_id` and an original URL. |
| No full article copies | `items` holds the headline and a system summary capped at 600 chars; there is no article-body column. |
| Social only via official embeds | `items.embed` stores the platform's oEmbed/API payload only. |

## Entities

```mermaid
erDiagram
  sources ||--o{ fetch_runs : "health"
  sources ||--o{ items : "publishes"
  sources ||--o{ registration_windows : "detected on"
  sources ||--o{ offers : "retailer"
  organisations ||--o{ tournaments : "organises"
  organisations ||--o{ official_hosts : "approved link hosts"
  tournaments ||--o{ registration_windows : "entry windows"
  tournaments ||--o{ matches : "results / live"
  registration_windows ||--o{ field_evidence : "per-field proof"
  story_clusters ||--o{ items : "Reported by N"
  items }o--o{ tournaments : "item_tournaments"
  items }o--o{ players : "item_players"
  products ||--o{ offers : "price comparison"
  offers ||--o{ price_history : ""
  fx_rates ||--o{ offers : "INR conversion"
  alert_subscriptions ||--o{ alert_deliveries : "sent once per kind"
```

| Group | Tables | Notes |
|---|---|---|
| Sources & health | `sources`, `fetch_runs`, `link_checks`, `coverage_checks` | Seeded from `config/sources.yaml`, editable in admin. `coverage_checks` is the daily gap monitor against official calendars. |
| Reference | `organisations`, `official_hosts`, `players`, `tournaments` | One public page per tournament (`slug`). |
| Registration | `registration_windows`, `field_evidence`, view `public_registration` | Fee stored in original currency plus an FX rate snapshot for ₹. Age category as min/max + cutoff date. |
| Content | `items`, `story_clusters`, `item_tournaments`, `item_players` | Dedup on canonical-URL hash and `(platform, external_id)`; `pg_trgm` title similarity for clustering. |
| Live/results | `matches` | Official sources only; player names kept exactly as the official source writes them. |
| Translation | `translations`, `glossary_terms` | Cache key = source-text hash + target language, so a changed headline is re-translated automatically. Low confidence → `needs_review`. |
| Shop | `products`, `offers`, `price_history`, `buying_guides`, `fx_rates` | Price, stock and "Price last checked" per store; affiliate URL kept separate from the original URL so the disclosure can be exact. |
| Alerts | `alert_subscriptions`, `alert_deliveries` | Opt-in time recorded; unique key prevents duplicate reminders. |
| Staff & audit | `staff_users`, `audit_log` | Roles: admin, editor, translator, viewer. |

## Tested behaviour

`db/test_schema.sql` loads throwaway fixtures (on `example.test` hosts), checks
each rule and rolls back. Result on PostgreSQL 16:

| # | Check | Result |
|---|---|---|
| T1 | Official source without manual URL check is rejected | Pass |
| T2 | Entry can't be marked verified without an admin | Pass |
| T3 | Admin-verified entry appears with status `closing_soon` and its Register link | Pass |
| T4 | Changed content on re-check flips it to `changed_needs_review` and clears verification | Pass |
| T5 | A registration link on a non-approved host hides the Register button | Pass |
| T6 | `http://` registration link rejected | Pass |
| T7 | Audit log records staff and job edits; deleting from it fails | Pass |
| T8 | Duplicate canonical URL rejected | Pass |
| T9 | Title similarity for clustering (0.91 on a reworded headline) | Pass |
| T10 | 15-day Closing Soon setting: 10 days out = Closing Soon, 20 days out = Open | Pass |

## Search index (Meilisearch, proposed)

One index per content type (`tournaments`, `items`, `products`), each document
holding the original text plus every translation as separate fields
(`title_hi`, `title_en`, …). To check in Phase 1: how well the tokenizer
handles each Indic script, with Typesense as the alternative.
