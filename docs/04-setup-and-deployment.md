# 04 · Setup and deployment

## What runs where

| Part | What it is | Where it runs |
|---|---|---|
| Web app | Next.js 16 (App Router): public site in 10 languages + `/admin` | Vercel |
| Workers | `npm run workers`: detection, daily re-check, gap monitor, reminders (BullMQ) | Railway or Render (a long-running service) |
| Database | PostgreSQL 16 | Railway / Render / AWS RDS |
| Queue + rate limits | Redis 7 | Railway / Render / Upstash |

## Run it on your computer

Needs Node.js 20+ and Docker (or your own PostgreSQL 16 and Redis 7).

```bash
npm install
cp .env.example .env.local          # then fill in SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
docker compose up -d                 # PostgreSQL on :5432, Redis on :6379

export $(grep -v '^#' .env.local | xargs)
npm run db:schema                    # creates all tables
# Database created before the News page existed? Run this once instead:
#   psql "$DATABASE_URL" -f db/migrations/002_news_images.sql
# Database created before the Videos and Social pages? Also run:
#   psql "$DATABASE_URL" -f db/migrations/003_social_video.sql
# And before tournament documents existed:
#   psql "$DATABASE_URL" -f db/migrations/004_tournament_documents.sql
#   psql "$DATABASE_URL" -f db/migrations/005_tournament_tracking.sql
#   psql "$DATABASE_URL" -f db/migrations/006_tournament_image.sql
#   psql "$DATABASE_URL" -f db/migrations/007_source_publishing.sql
#   psql "$DATABASE_URL" -f db/migrations/008_live_scores.sql
#   psql "$DATABASE_URL" -f db/migrations/009_tournament_prize_live.sql
#   psql "$DATABASE_URL" -f db/migrations/010_calendar_read.sql
#   psql "$DATABASE_URL" -f db/migrations/011_media_terms.sql
#   psql "$DATABASE_URL" -f db/migrations/012_live_wst.sql
#   psql "$DATABASE_URL" -f db/migrations/013_default_english.sql
npm run db:seed                      # sources, glossary, the 4 researched candidates, your admin login

npm run dev                          # http://localhost:3000  (redirects to /hi)
npm run workers                      # in a second terminal
```

The admin portal is switched off: `/admin` returns 404. Tournaments, documents and updates are
published straight from the official sources. To turn the portal back on, set `ADMIN_ENABLED=1`
in `.env.local` and restart; then sign in at `http://localhost:3000/admin` with
`ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Run a single job once, without Redis: `npx tsx workers/index.ts --once detect`
(or `news`, `media`, `recheck`, `gaps`, `reminders`).

News also refreshes by itself when someone opens the News page and the stories are
more than 5 minutes old. An open News page checks every minute and shows new stories without a reload. The same data is available as JSON at
`/api/news?category=news|results|rankings|opinion&region=india|global&when=today|week|month|2025&page=1&limit=24`.

### Cron without Redis (registrations)

On a machine without Redis, registrations are collected by cron instead of `npm run workers`:

```
*/15 * * * * "/path/to/Snooker world/scripts/cron-job.sh" detect    # official sites, live
0 6 * * *    "/path/to/Snooker world/scripts/cron-job.sh" recheck   # re-read live entries, daily
20 */2 * * * "/path/to/Snooker world/scripts/cron-job.sh" track     # follow tournaments, every 2h
40 5 * * *   "/path/to/Snooker world/scripts/cron-job.sh" republish # re-read every auto-published tournament, daily
* * * * *    "/path/to/Snooker world/scripts/cron-job.sh" live      # live scores, every minute
20 5 * * *   "/path/to/Snooker world/scripts/cron-job.sh" wst       # professional events from worldsnooker.com, daily
```

`scripts/cron-job.sh` loads `.env.local`, skips a run if the previous one is still going, and
logs to `logs/cron.log`. Each run reads the official sites fresh (respecting robots.txt and
each source's poll interval), and entry notices for past years or finished seasons are skipped,
so only current registrations reach the review queue. On macOS, if `logs/cron.log` stays empty,
give `/usr/sbin/cron` Full Disk Access in System Settings → Privacy & Security.

### Registration and tournament pages

Registration lists entry windows staff have verified, grouped by level (professional tour,
international, national, open events, state & district) with the biggest events first
(`level_rank()` in the database), and filtered by category. Each tournament page shows how
to enter, the eligibility criteria per entry window, and important documents. Staff add
documents at `/admin/review/t/<id>` (bottom of the page), either by link or with
"Find documents on the official pages", which suggests PDF and form links found on the
tournament's official pages for approval. Only approved documents are public.

### Publishing straight from sources (migration 007)

`detect` publishes each new tournament as soon as it finds it (`verified_method='source'`):
it reads the official page with text rules (`src/lib/tracking/rules.ts`: name, level, dates,
deadline, fee, categories, age cut-off, city/state), skips results and past seasons, merges
duplicates (the richer listing wins), and saves the page's PDFs and poster. `read_method`
records how a tournament was read (`rules`, `claude` or `admin`). With Claude credentials the
`track` job re-reads pages more accurately; without them the rules are used. Run
`scripts/cron-job.sh publish` to publish anything waiting and `republish` to re-read all
auto-published tournaments after changing the rules.

The Registration page lists India first, then by level (professional tour → state & district),
from announcement until the entry deadline; closed entries whose event is still to come are
in a collapsible section. Table view is the default, with grouping by level, stage, state,
deadline month or source.

Indian state sources added: KSBA Karnataka (`myksba.com/events.html`) and Rajasthan
(`bsar.in`). `cuesportsindia.com` is off (expired HTTPS certificate).

### Live scores (migration 008)

`/live` lists matches being played now, running tournaments (India first), tournaments starting
within two weeks and those finished in the last three days. Each tournament has a page with
Live & today, Schedule, Results (frame scores and 50+ breaks), Prize money and Players.

| Service | Covers | Setting |
|---|---|---|
| World Snooker Tour (wst.tv) | Professional tour: every ranking and invitational event, qualifiers, Championship League (the scores on www.wst.tv/matches) | None. The public JSON behind wst.tv: the season's events, each event's matches, and frame scores from its GraphQL service. |
| snooker.org API | Q Tour, World Seniors, women's and other WPBSA events (main-tour events come from WST) | `SNOOKER_ORG_REQUESTED_BY`: a value agreed with snooker.org (email webmaster@snooker.org). Without it these scores are not read. |
| CueScore API (public, beta) | Club, state and amateur events scored on CueScore | None. Tournaments are found from `cuescore.com/tournament/...` links on official pages, documents and news, or listed in `CUESCORE_TOURNAMENTS`. |

The `live` job (`scripts/cron-job.sh live`, every minute) and open Live pages share one pace
through `live_polls`: WST's season every 6 hours and each running event's matches every minute
while a match is on (5 minutes otherwise), with frame scores for the matches being played;
snooker.org's live matches every minute and each running event every
3 minutes (10 when nothing is live); CueScore every 2 minutes per running tournament, 8 s
between requests. Only one pass runs at a time (Postgres advisory lock). Open pages check
`/api/live?version=1` every 20 seconds and redraw when scores change; a warning shows when an
event with live matches hasn't been updated for 6 minutes.

Tournaments from the Registration pages that have no scoring feed are shown while being played
("Being played now") and from 14 days before they start ("Starting soon"), with their dates,
documents, official site, and, when set, prize fund and the organiser's own live-scores page
(`tournaments.prize_fund`, `prize_currency`, `live_scores_url`, migration 009). A live event is tied to its Registration
tournament automatically (same dates, similar name), and the tournament page links to it.

### Professional tournaments from the WST calendar (migration 010)

The `wst` job (`workers/wst-calendar.ts`, daily 05:20 IST) reads
`worldsnooker.com/full-calendar/` and, for every event shown as in progress or upcoming,
creates the tournament (`read_method = 'calendar'`) or keeps it current: dates, venue, city,
country. Each event's own page adds its photo and the winner's prize when its JSON-LD dates
match the calendar's. Changes to tournaments created by hand or from the calendar are logged
in `tournament_updates` (shown under "Latest updates", evidence: the calendar row). If the
calendar's layout changes, the job reports "no upcoming events found" instead of guessing.

### Tournament sources by category (migration 006)

Registration notices come from official sources, switched on by staff at `/admin/sources`
(**Verify**). The `detect` job reads web pages and RSS feeds. In a feed, a post counts once,
by its title ("… | Enter Now", "… | Tournament Information"), plus "Enter …" links to SnookerScores
from other posts. The tracker and "Find documents" then take each tournament's poster
(`og:image` from the official site, migration 006), PDFs and entry links from its official page.

| Category | Sources |
|---|---|
| Professional tour | `wst`, `wpbsa`, `wpbsa-news` (RSS), `wpbsa-snookerscores` |
| International | `wsf`, `wsf-news` (RSS), `wcbs` (IBSF announcements), `ebsa`, `pabsa`, `wws` (women) |
| National | `bsfi` (RSS), `epsb` (England) |
| Open events | `wws`, `wss` (seniors), `wdbs` (disability) |
| State & district | the 37 BSFI affiliates (`ksba-karnataka`, `bsam-maharashtra`, …); none has its own website yet |

Can't be read: `ibsf` (ibsf.info shows unrelated content), `acbs` (JavaScript-only site),
`cuesportsindia` (HTTPS certificate expired), SnookerScores event pages (403; its entry-pack PDFs
on cdn.snookerscores.net are readable).

### Automatic tournament updates (migration 005)

Once staff have verified a tournament, the `track` job follows it from announcement until the
event ends. Every 2 hours it re-reads the tournament's official page, its entry pages and
linked PDFs (robots.txt respected). When they change, Claude (`claude-opus-5-5`) reads them and
the site updates dates, venue, deadlines, fees, age rules, the registration link, postponement or
cancellation, and new documents. Each change is applied only if Claude quotes the official
text and that quote is found on the page (or comes from an official PDF). The new registration
link must also be on an official host. A new entry window (for example a new Junior category) is
never published automatically; it goes to the review queue. Finished events are marked completed.

Every change is listed on the tournament page under "Latest updates" and at
`/admin/review/t/<id>#tracking`, with the source and an **Undo** button. "Check official sources
now" runs it straight away. Unchanged pages are skipped (content hash), with a full re-read weekly,
so Claude is only called when an official page changes.

Claude credentials, on your machine: `ant auth login` (browser sign-in), or set
`ANTHROPIC_API_KEY` in `.env.local`. On a server, use `ANTHROPIC_API_KEY`. Without credentials
the job skips and the admin panel says so.

### Videos and Social

The `media` job runs every 10 minutes (and when someone opens Videos or Social and the data is
more than 10 minutes old).

- **Videos** come from the official snooker YouTube channels listed in `src/lib/media/accounts.ts`,
  through the YouTube Data API. Set `YOUTUBE_API_KEY` in `.env.local` (free key: Google Cloud
  console → create a project → enable "YouTube Data API v3" → Credentials → Create API key →
  restrict it to that API). The job uses about 1,500 of the free 10,000 daily units: channel
  uploads every 10 minutes, and a search for live snooker streams every 30 minutes.
  Without a key, the Videos page stays empty and /admin/sources shows "no YOUTUBE_API_KEY set".
- **Social** reads public Bluesky accounts by itself. Instagram, X, Facebook and TikTok posts are
  added by staff at `/admin/social` by pasting a post link; they are shown with the platform's
  official embed. Those platforms don't allow automatic reading without paid or approved access,
  and stories can't be embedded at all.
- Channels and accounts can be switched off at `/admin/sources`.

JSON: `/api/videos?category=live|highlights|full|interviews|coaching|shorts&live=1&region=&org=&page=&limit=`
and `/api/social?group=players|official|media|clips&platform=bluesky|instagram|x|facebook|tiktok|youtube&region=&org=&page=&limit=`.

### Checks

```bash
npm run typecheck                    # TypeScript
node scripts/check-messages.mjs      # all 10 language files have every key and placeholder
node scripts/contrast-check.mjs      # colour contrast for every allowed pair
psql "$DATABASE_URL" -f db/test_schema.sql   # database rules (rolled back; run on an empty test DB)
npm run build
```

## Deploy

### 1. Database and Redis (Railway example)
1. New Railway project → add **PostgreSQL** and **Redis**.
2. From the PostgreSQL service, copy the connection URL. Run once from your computer:
   `DATABASE_URL=<url> npm run db:schema` then
   `DATABASE_URL=<url> ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run db:seed`.

### 2. Web app on Vercel
1. Import the repository in Vercel (framework: Next.js; defaults are fine).
2. Environment variables: `DATABASE_URL`, `REDIS_URL`, `SITE_URL` (your https domain),
   `SESSION_SECRET` (48+ random characters), and any channel/translation keys from `.env.example`.
3. Serverless functions open many short-lived connections. Use the database's pooled
   connection string (PgBouncer) for `DATABASE_URL` on Vercel.

### 3. Workers on Railway (or Render)
1. Add a service from the same repository.
2. Start command: `npm run workers`. Build command: `npm install`.
3. Same environment variables as Vercel. Use the direct (non-pooled) database URL here.

### 4. After the first deploy
1. Sign in to `/admin` → **Sources**. Open each official site yourself and click
   **I checked this URL**. Nothing is fetched from a source until you do.
2. **Settings** → add the GBP→₹ (and other) exchange rates you want shown, naming the source.
3. **Review queue** → check and verify the researched entries.

## Alert channels (optional, each switches on when configured)

| Channel | Needs | Notes |
|---|---|---|
| Email | `SMTP_URL`, `ALERT_FROM_EMAIL` | Double opt-in: a confirmation link is emailed first. |
| Browser push | VAPID keys (`npx web-push generate-vapid-keys`) | The browser's permission prompt is the opt-in. |
| WhatsApp | WhatsApp Business Platform (Cloud API) number, token, and two **Meta-approved** templates | `WHATSAPP_CONFIRM_TEMPLATE` has a URL button pointing to `/api/alerts/confirm?token={{1}}`; `WHATSAPP_TEMPLATE_NAME` body takes tournament, deadline, link. Meta charges per template message. |

Until a channel is configured, the alerts page says it isn't switched on yet rather than taking sign-ups it can't serve.

## Machine translation (optional)

Set `TRANSLATE_PROVIDER=google` and `GOOGLE_TRANSLATE_API_KEY`. Admins then get a
**Machine-translate** button on each entry. Glossary terms are protected during
translation; results that lose a protected term go to review and stay hidden.
Without a provider, content shows in its original language with a note saying so,
and admins can add translations by hand. Bhashini / IndicTrans2 adapters are planned
for the News phase (`src/lib/translate.ts` is the single place to add them).

## Security notes

- Admin sessions: signed, HTTP-only cookie (12 h); passwords hashed with bcrypt (cost 12).
- Sign-in and sign-up are rate-limited (Redis, or memory if Redis is down).
- Every query is parameterised; every form and query-string value is validated with zod or an allow-list.
- Security headers set in `next.config.ts`. `/admin` and `/api` are disallowed in robots.txt.
- Secrets only in environment variables; `.env.local` is git-ignored.

## Hosting on Vercel + Neon + GitHub Actions

- **Website:** Vercel, imported from the GitHub repo (production branch `main`). The build needs no
  environment variables; the site needs them at runtime.
- **Database:** Neon Postgres, added from the Vercel project's Storage tab. Neon sets
  `DATABASE_URL` (pooled, used by the site) and `DATABASE_URL_UNPOOLED` (direct, used for loading
  the schema and data and by the jobs). The site turns prepared statements off on a `-pooler` URL
  and keeps 3 connections per function instance.
- **Background jobs:** `.github/workflows/jobs.yml` runs `workers/index.ts --once <job>` on a
  schedule sized for the GitHub Free plan (2,000 Actions minutes a month in a private repo): one
  run every 2 hours at :35 UTC does news, live, detect, media and reminders; tracking is added at
  06:35 and 18:35 UTC and the daily jobs (wst, republish, recheck, gaps) at 00:35 UTC (06:05 IST).
  `node_modules` is cached so most runs skip `npm ci`. That's about 30-45 billed minutes a day;
  check Settings → Billing → Usage after a few days. Redis and BullMQ aren't used there. News,
  videos, social and live scores also refresh on page views, so the runs are only the backstop. GitHub turns schedules off in a repo with no commits for 60 days; re-enable
  them in the Actions tab. Run any job by hand from Actions → Background jobs → Run workflow.
- **Vercel environment variables:** `SITE_URL` (the site's https address), `SESSION_SECRET`,
  `YOUTUBE_API_KEY`, plus optional `ANTHROPIC_API_KEY`, `SNOOKER_ORG_REQUESTED_BY`, `CONTACT_EMAIL`.
  `REDIS_URL` isn't needed: rate limits fall back to memory.
- **GitHub repository secrets** (Settings → Secrets and variables → Actions): `DATABASE_URL` (use
  Neon's *unpooled* URL), `YOUTUBE_API_KEY`, optional `ANTHROPIC_API_KEY`, `SNOOKER_ORG_REQUESTED_BY`.
  Variable: `SITE_URL`.
- **Moving the data:** `pg_dump --no-owner --no-privileges "$LOCAL_URL" | psql "$NEON_UNPOOLED_URL"`.

### News, videos and posts on Live scores cards (migration 011)

`src/lib/live/related.ts` links items to each card on the Live scores page: an item belongs to a
tournament when its title, summary or post text contains the tournament's name (years, seasons and
ordinals removed) or one of its `media_terms`, and it was published from 14 days before the start to
3 days after the end. An item naming two tournaments goes to the longer match ("German Masters", not
"Masters"). YouTube streams on air show as **Watch live**, scheduled ones with their start time.
Set `tournaments.media_terms` for events known by other names in the media (e.g. IBSF's Bangkok
event is "IBSF World Snooker Championships" on IBSF TV).
