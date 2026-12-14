# 05 · Admin guide

Sign in at `/admin`. Roles: **admin** (everything, including verifying), **editor**
(edit and reject, can't verify), **translator** (translations only), **viewer** (read only).

## The rule behind everything

Nothing appears on the public site until an admin has opened the organiser's own
page and checked every field. If a fact can't be confirmed, leave the field
empty: the site shows "Unverified" instead of a guess.

## 1. Switch on sources (once per source)

**Sources** lists every source from `config/sources.yaml`. Official ones start
switched off. For each:

1. Click the address and look at the site yourself. Is it really the federation's or organiser's own site?
2. Read the research note. Two sources are **ON HOLD** (IBSF's `ibsf.info` and ACBS's `acbs.qa`)
   because they couldn't be confirmed automatically. Clear the hold only if you're sure.
3. Tick the box and click **I checked this URL**.

The 30 BSFI state associations are listed with their BSFI profile pages. Each needs its
own website or official social account found before it's useful. Edit `config/sources.yaml`
and re-run the seed, or add it in the database.

**Approved registration hosts** (bottom of the page): the Register button only appears when an
entry's link is on one of its organiser's approved hosts (for example `snookerscores.net` for WPBSA).

## 2. Review an entry

**Review queue** shows, in this order:
- **CHANGED since verified**: the daily re-check found different dates or fees on the organiser's page. The entry stays on the site with a "re-checking" badge until you review it.
- **Auto-detected / Waiting for review**: new entry windows.
- **Tournaments to confirm**: events found in the news with no official notice yet.

On an entry:
1. Open every evidence link.
2. Correct any field. Times need a zone: `2026-12-23T12:00:00Z` (UTC) or `2026-12-23T17:30:00+05:30` (IST).
3. Write eligibility in your own words. Don't paste the organiser's text.
4. Tick all five boxes and click **Verify**. The site checks the source is a checked official source, the link host is approved and a deadline is present, and refuses otherwise.

**Reject** removes it from the queue with a reason; both actions are in the audit log.

## 3. Translations

Without a translation provider, names and eligibility show in their original language with a note.
Add a translation by hand under **Translations** on the entry page. Hand translations are shown without
the "Machine translated" label. With a provider set, **Machine-translate** fills all 9 other languages;
low-confidence results are held back for review.

## 4. Settings

- **Closing soon**: currently **15 days**.
- **Exchange rates**: foreign fees show "₹ conversion not available yet" until you add a rate here,
  naming where it came from (e.g. RBI reference rate) and its date. The site always shows the rate's date.

## 5. Dashboard and audit log

The dashboard shows queue sizes, sources awaiting a check, fetch errors and coverage gaps.
The **Audit log** records every change to entries, tournaments and approved hosts: who, when,
which fields, and why. It can't be edited or deleted.

## What the workers do on their own

| Job | When | What |
|---|---|---|
| detect | every 10 min (each source at its own poll interval) | Reads switched-on official sources' event pages and queues new entry links as **Auto-detected**. |
| recheck | daily 06:00 IST | Re-reads each live entry's page. Only dates, fees and deadline lines count, so counters and adverts don't cause false alarms. Also checks the Register link still works. |
| gaps | daily 06:30 IST | Compares official calendars (WST, WPBSA SnookerScores) with the portal and lists missing events on the dashboard. |
| reminders | hourly | Sends 3-day and 1-day reminders to confirmed subscribers. Never sends the same one twice. |

All fetching identifies itself as `SnookerWorldBot`, follows robots.txt and backs off on errors.
