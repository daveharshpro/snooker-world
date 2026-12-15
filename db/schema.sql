-- =====================================================================
--  Snooker World : PostgreSQL schema (approved 2026-12-11)
--  Target: PostgreSQL 16+. Extensions: pg_trgm (title similarity), citext.
--  Conventions: UUID keys, timestamptz everywhere (stored UTC, shown IST),
--  every user-visible row traces back to a `sources` row and a URL.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- gen_random_uuid()

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
CREATE TYPE region_t        AS ENUM ('india', 'global');
CREATE TYPE lang_t          AS ENUM ('hi','en','ta','te','mr','bn','kn','ml','gu','pa','other');
CREATE TYPE source_kind_t   AS ENUM ('official_body','tournament_organiser','news_outlet',
                                     'news_aggregator','snooker_site','social_account',
                                     'video_channel','retailer','results_provider');
CREATE TYPE platform_t      AS ENUM ('web','rss','x','instagram','facebook','youtube','reddit','bluesky','tiktok');
CREATE TYPE item_type_t     AS ENUM ('news','result','transfer_ranking','opinion',
                                     'social_post','video','official_notice');
CREATE TYPE item_status_t   AS ENUM ('visible','hidden_noise','hidden_admin','pending');
CREATE TYPE event_level_t   AS ENUM ('district','state','national','asian','world',
                                     'professional_tour','q_school','amateur_open','other');
CREATE TYPE category_t      AS ENUM ('open','junior','women','seniors','para','masters');
CREATE TYPE verify_status_t AS ENUM ('detected','pending_review','verified','rejected',
                                     'changed_needs_review','withdrawn');
CREATE TYPE review_status_t AS ENUM ('auto','needs_review','approved','corrected');
CREATE TYPE match_status_t  AS ENUM ('scheduled','live','finished','walkover','cancelled');
CREATE TYPE stock_t         AS ENUM ('in_stock','low_stock','out_of_stock','unknown');
CREATE TYPE shop_cat_t      AS ENUM ('cues','cases','tables','balls','chalk_tips','cloth',
                                     'rests_extensions','gloves','lights','apparel',
                                     'books_training','club_equipment','second_hand');
CREATE TYPE skill_t         AS ENUM ('beginner','intermediate','advanced','club_owner');
CREATE TYPE channel_t       AS ENUM ('web_push','email','whatsapp');
CREATE TYPE role_t          AS ENUM ('admin','editor','translator','viewer');
CREATE TYPE fetch_result_t  AS ENUM ('ok','not_modified','http_error','timeout',
                                     'parse_error','robots_blocked','rate_limited');

-- ---------------------------------------------------------------------
-- People who run the portal
-- ---------------------------------------------------------------------
CREATE TABLE staff_users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         citext UNIQUE NOT NULL,
  display_name  text NOT NULL,
  role          role_t NOT NULL DEFAULT 'viewer',
  password_hash text,                              -- bcrypt; NULL = cannot sign in
  languages     lang_t[] NOT NULL DEFAULT '{}',   -- languages they may review
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 1. Sources: the registry behind every source badge.
--    Seeded from config/sources.yaml, then editable in the admin panel.
-- ---------------------------------------------------------------------
CREATE TABLE sources (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug               text UNIQUE NOT NULL,
  name               text NOT NULL,                  -- shown on the badge
  kind               source_kind_t NOT NULL,
  platform           platform_t NOT NULL DEFAULT 'web',
  homepage_url       text NOT NULL,
  feed_url           text,                           -- RSS/Atom/API endpoint
  platform_handle    text,                           -- @handle, channel id, subreddit
  favicon_url        text,                           -- cached copy, not hotlinked
  languages          lang_t[] NOT NULL DEFAULT '{en}',
  region             region_t NOT NULL,
  country_code       char(2),                        -- ISO 3166-1
  state_code         text,                           -- ISO 3166-2:IN, e.g. IN-MH
  is_official        boolean NOT NULL DEFAULT false, -- may feed Registration / Live
  trust_tier         smallint NOT NULL DEFAULT 3 CHECK (trust_tier BETWEEN 1 AND 5),
  poll_minutes       smallint NOT NULL DEFAULT 15 CHECK (poll_minutes BETWEEN 1 AND 1440),
  live_poll_minutes  smallint CHECK (live_poll_minutes BETWEEN 1 AND 60),
  robots_checked_at  timestamptz,
  robots_allows      boolean,
  terms_notes        text,                           -- licence / embed rules
  pre_check          text,                           -- research note from config (not a verification)
  hold               boolean NOT NULL DEFAULT false, -- do not activate: needs extra checking
  url_verified_by    uuid REFERENCES staff_users(id),-- spec: verify official URLs by hand
  url_verified_at    timestamptz,
  active             boolean NOT NULL DEFAULT true,
  last_fetch_at      timestamptz,
  last_success_at    timestamptz,
  consecutive_errors integer NOT NULL DEFAULT 0,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  -- An official source cannot go live until a person has checked its URL.
  CONSTRAINT official_needs_manual_check
    CHECK (NOT (is_official AND active) OR url_verified_at IS NOT NULL)
);

CREATE TABLE fetch_runs (                            -- feeds the health dashboard
  id             bigserial PRIMARY KEY,
  source_id      uuid NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  started_at     timestamptz NOT NULL DEFAULT now(),
  finished_at    timestamptz,
  result         fetch_result_t,
  http_status    smallint,
  attempt        smallint NOT NULL DEFAULT 1,
  items_seen     integer NOT NULL DEFAULT 0,
  items_new      integer NOT NULL DEFAULT 0,
  error_message  text
);
CREATE INDEX fetch_runs_source_time ON fetch_runs (source_id, started_at DESC);

-- ---------------------------------------------------------------------
-- 2. Reference entities
-- ---------------------------------------------------------------------
CREATE TABLE organisations (                         -- federations, organisers, clubs
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name           text NOT NULL,
  short_name     text,
  source_id      uuid REFERENCES sources(id),        -- its official website as a source
  region         region_t NOT NULL,
  country_code   char(2),
  state_code     text,
  website_url    text
);

CREATE TABLE players (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             text UNIQUE NOT NULL,
  name_en          text NOT NULL,                    -- canonical spelling for glossary
  country_code     char(2),
  state_code       text,
  is_indian        boolean GENERATED ALWAYS AS (country_code = 'IN') STORED,
  official_profile_url text,
  social_handles   jsonb NOT NULL DEFAULT '{}'::jsonb -- {"x":"...","instagram":"..."}
);

CREATE TABLE tournaments (                           -- one SEO page per row
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             text UNIQUE NOT NULL,
  name_original    text NOT NULL,
  name_lang        lang_t NOT NULL DEFAULT 'en',
  season           text,                             -- e.g. '2026/27'
  level            event_level_t NOT NULL,
  categories       category_t[] NOT NULL DEFAULT '{open}',
  region           region_t NOT NULL,
  country_code     char(2),
  state_code       text,
  city             text,
  venue            text,
  organiser_id     uuid REFERENCES organisations(id),
  starts_on        date,                             -- NULL = not yet verified
  ends_on          date,
  timezone         text NOT NULL DEFAULT 'Asia/Kolkata',
  official_url     text,
  source_id        uuid REFERENCES sources(id),
  verify_status    verify_status_t NOT NULL DEFAULT 'pending_review',
  verified_by      uuid REFERENCES staff_users(id),
  verified_at      timestamptz,
  review_note      text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on IS NULL OR starts_on IS NULL OR ends_on >= starts_on),
  CHECK (verify_status <> 'verified' OR (verified_at IS NOT NULL AND official_url IS NOT NULL))
);
CREATE INDEX tournaments_dates ON tournaments (starts_on, region, level);

-- ---------------------------------------------------------------------
-- 3. REGISTRATION (most important).
--    One row per entry window. Each fact is backed by field_evidence,
--    so any field without evidence renders as "Unverified".
-- ---------------------------------------------------------------------
CREATE TABLE registration_windows (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id          uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  label                  text,                       -- e.g. 'Junior U-18 entries'
  categories             category_t[] NOT NULL DEFAULT '{open}',
  age_min                smallint,
  age_max                smallint,
  age_cutoff_date        date,                       -- "under 18 as on ..."
  opens_at               timestamptz,                -- NULL = not announced
  closes_at              timestamptz,
  entry_fee_amount       numeric(12,2),
  entry_fee_currency     char(3),                    -- ISO 4217
  fee_fx_rate_id         bigint,                     -- FK added below
  eligibility_original   text,                       -- short, system-written summary
  eligibility_lang       lang_t,
  registration_url       text,                       -- MUST be the organiser's own page
  registration_url_host  text GENERATED ALWAYS AS
                           (lower(substring(registration_url from '^https?://([^/:]+)'))) STORED,
  source_id              uuid NOT NULL REFERENCES sources(id),
  source_url             text NOT NULL,              -- page the window was detected on
  source_published_at    timestamptz,
  detected_at            timestamptz NOT NULL DEFAULT now(),
  last_checked_at        timestamptz,                -- daily re-check job
  content_hash           text,                       -- detects changes on re-check
  verify_status          verify_status_t NOT NULL DEFAULT 'detected',
  verified_by            uuid REFERENCES staff_users(id),
  verified_method        text CHECK (verified_method IN ('admin','auto')),
  verified_at            timestamptz,
  review_note            text,
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now(),
  CHECK (closes_at IS NULL OR opens_at IS NULL OR closes_at > opens_at),
  CHECK (entry_fee_amount IS NULL OR entry_fee_currency IS NOT NULL),
  CHECK (registration_url IS NULL OR registration_url ~ '^https://'),
  -- Spec: goes live only after an admin verifies it.
  CHECK (verify_status <> 'verified'
         OR (verified_method = 'admin' AND verified_by IS NOT NULL AND verified_at IS NOT NULL
             AND registration_url IS NOT NULL))
);
CREATE INDEX reg_closes ON registration_windows (closes_at) WHERE verify_status = 'verified';
CREATE INDEX reg_queue  ON registration_windows (detected_at)
  WHERE verify_status IN ('detected','pending_review','changed_needs_review');

-- Hosts each organiser is allowed to send people to. The Register button
-- is shown only when registration_url_host is on this list.
CREATE TABLE official_hosts (
  organisation_id  uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  host             text NOT NULL,                    -- e.g. 'entries.example.org'
  added_by         uuid NOT NULL REFERENCES staff_users(id),
  added_at         timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organisation_id, host)
);

-- Per-field provenance: where each date/fee/rule was read from.
CREATE TABLE field_evidence (
  id               bigserial PRIMARY KEY,
  entity_type      text NOT NULL CHECK (entity_type IN ('tournament','registration_window','match')),
  entity_id        uuid NOT NULL,
  field_name       text NOT NULL,                    -- 'closes_at', 'entry_fee_amount', ...
  value_text       text NOT NULL,                    -- normalised value as recorded
  evidence_url     text NOT NULL,
  evidence_excerpt text CHECK (char_length(evidence_excerpt) <= 300), -- short, for reviewers only
  captured_at      timestamptz NOT NULL DEFAULT now(),
  confirmed_by     uuid REFERENCES staff_users(id),
  confirmed_at     timestamptz,
  superseded_at    timestamptz                       -- set when a newer reading replaces it
);
CREATE INDEX field_evidence_entity ON field_evidence (entity_type, entity_id, field_name)
  WHERE superseded_at IS NULL;

-- ---------------------------------------------------------------------
-- 4. Content items: news, social posts, videos, notices
-- ---------------------------------------------------------------------
CREATE TABLE story_clusters (                        -- "Reported by N sources"
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_item_id     uuid,                             -- FK added below
  first_seen_at    timestamptz NOT NULL DEFAULT now(),
  last_updated_at  timestamptz NOT NULL DEFAULT now(),
  source_count     integer NOT NULL DEFAULT 1,
  region           region_t,
  item_type        item_type_t
);

CREATE TABLE items (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id         uuid NOT NULL REFERENCES sources(id),
  type              item_type_t NOT NULL,
  platform          platform_t NOT NULL DEFAULT 'web',
  external_id       text,                            -- tweet id, video id, guid
  url               text NOT NULL,                   -- link to the original
  canonical_url     text NOT NULL,                   -- tracking params stripped
  canonical_hash    text GENERATED ALWAYS AS (md5(canonical_url)) STORED,  -- dedup key, not security
  title_original    text NOT NULL,                   -- headline as published
  summary_original  text CHECK (char_length(summary_original) <= 600), -- system-written, never copied
  summary_method    text CHECK (summary_method IN ('feed_description','model','editor')),
  language          lang_t NOT NULL,
  published_at      timestamptz,                     -- NULL shows "Publish time unknown"
  fetched_at        timestamptz NOT NULL DEFAULT now(),
  last_checked_at   timestamptz NOT NULL DEFAULT now(),
  link_ok           boolean,                         -- broken-link checker
  region            region_t NOT NULL,
  tags              text[] NOT NULL DEFAULT '{}',
  cluster_id        uuid REFERENCES story_clusters(id),
  snooker_score     real CHECK (snooker_score BETWEEN 0 AND 1),  -- classifier
  status            item_status_t NOT NULL DEFAULT 'pending',
  embed             jsonb,                           -- official oEmbed/API payload only
  image_url         text,                            -- news tile picture, linked from the publisher
  UNIQUE (canonical_hash),
  UNIQUE (platform, external_id)
);
CREATE INDEX items_feed     ON items (status, region, type, published_at DESC);
CREATE INDEX items_title_trgm ON items USING gin (title_original gin_trgm_ops);
CREATE INDEX items_media    ON items (type, published_at DESC) WHERE type IN ('video', 'social_post');
CREATE INDEX items_tags     ON items USING gin (tags);

ALTER TABLE story_clusters
  ADD CONSTRAINT story_clusters_lead_fk FOREIGN KEY (lead_item_id) REFERENCES items(id);

CREATE TABLE item_tournaments (item_id uuid REFERENCES items(id) ON DELETE CASCADE,
  tournament_id uuid REFERENCES tournaments(id) ON DELETE CASCADE,
  confidence real, PRIMARY KEY (item_id, tournament_id));
CREATE TABLE item_players (item_id uuid REFERENCES items(id) ON DELETE CASCADE,
  player_id uuid REFERENCES players(id) ON DELETE CASCADE,
  confidence real, PRIMARY KEY (item_id, player_id));

-- ---------------------------------------------------------------------
-- 5. Live scores and results (official sources only)
-- ---------------------------------------------------------------------
CREATE TABLE matches (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id   uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  round_name      text,
  best_of         smallint,
  player1_id      uuid REFERENCES players(id),
  player2_id      uuid REFERENCES players(id),
  player1_name    text NOT NULL,                     -- as the official source writes it
  player2_name    text NOT NULL,
  frames_p1       smallint,
  frames_p2       smallint,
  frame_scores    jsonb,                             -- [{"p1":72,"p2":10,"breaks":[...]}]
  status          match_status_t NOT NULL DEFAULT 'scheduled',
  scheduled_at    timestamptz,
  source_id       uuid NOT NULL REFERENCES sources(id),
  source_url      text NOT NULL,
  last_checked_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX matches_live ON matches (status, tournament_id);

-- ---------------------------------------------------------------------
-- 6. Translation: cache, glossary, review
-- ---------------------------------------------------------------------
CREATE TABLE glossary_terms (
  id             bigserial PRIMARY KEY,
  term_en        text NOT NULL,                      -- 'century break', 'Triple Crown'
  kind           text NOT NULL CHECK (kind IN ('term','player','tournament','organisation')),
  lang           lang_t NOT NULL,
  rendering      text NOT NULL,                      -- required output in that language
  keep_latin     boolean NOT NULL DEFAULT false,     -- e.g. keep 'WPBSA' as is
  notes          text,
  approved_by    uuid REFERENCES staff_users(id),
  version        integer NOT NULL DEFAULT 1,
  UNIQUE (term_en, lang)
);

CREATE TABLE translations (
  id              bigserial PRIMARY KEY,
  entity_type     text NOT NULL,                     -- 'item','tournament','registration_window','product','ui'
  entity_id       text NOT NULL,
  field_name      text NOT NULL,                     -- 'title','summary','eligibility'
  source_lang     lang_t NOT NULL,
  target_lang     lang_t NOT NULL,
  source_hash     bytea NOT NULL,                    -- cache key: changes when the source text changes
  text            text NOT NULL,
  provider        text NOT NULL,                     -- 'bhashini','indictrans2','google','azure','human'
  glossary_version integer,
  confidence      real CHECK (confidence BETWEEN 0 AND 1),
  review_status   review_status_t NOT NULL DEFAULT 'auto',
  reviewed_by     uuid REFERENCES staff_users(id),
  reviewed_at     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (entity_type, entity_id, field_name, target_lang, source_hash)
);
CREATE INDEX translations_review ON translations (target_lang, created_at)
  WHERE review_status = 'needs_review';

-- ---------------------------------------------------------------------
-- 7. Shop
-- ---------------------------------------------------------------------
CREATE TABLE fx_rates (
  id          bigserial PRIMARY KEY,
  base        char(3) NOT NULL,
  quote       char(3) NOT NULL DEFAULT 'INR',
  rate        numeric(18,8) NOT NULL CHECK (rate > 0),
  provider    text NOT NULL,
  as_of       timestamptz NOT NULL,
  UNIQUE (base, quote, as_of)
);
ALTER TABLE registration_windows
  ADD CONSTRAINT reg_fx_fk FOREIGN KEY (fee_fx_rate_id) REFERENCES fx_rates(id);

CREATE TABLE products (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug           text UNIQUE NOT NULL,
  category       shop_cat_t NOT NULL,
  brand          text,
  model          text NOT NULL,
  specs          jsonb NOT NULL DEFAULT '{}'::jsonb, -- tip mm, weight g, length, wood...
  skill_levels   skill_t[] NOT NULL DEFAULT '{}',
  summary_en     text,                               -- system/editor written
  image_url      text,                               -- only images we may use
  active         boolean NOT NULL DEFAULT true
);

CREATE TABLE offers (                                -- one product at one store
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id       uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  retailer_id      uuid NOT NULL REFERENCES sources(id),   -- kind = 'retailer'
  url              text NOT NULL,                          -- original product page
  affiliate_url    text,                                   -- disclosed in UI when present
  price_amount     numeric(12,2),
  price_currency   char(3),
  price_inr        numeric(12,2),                          -- converted, with fx_rate_id
  fx_rate_id       bigint REFERENCES fx_rates(id),
  stock            stock_t NOT NULL DEFAULT 'unknown',
  ships_to_india   boolean,
  price_checked_at timestamptz,                            -- "Price last checked"
  UNIQUE (product_id, retailer_id)
);
CREATE TABLE price_history (
  offer_id     uuid NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
  checked_at   timestamptz NOT NULL,
  price_amount numeric(12,2),
  stock        stock_t NOT NULL,
  PRIMARY KEY (offer_id, checked_at)
);
CREATE TABLE buying_guides (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        text UNIQUE NOT NULL,
  category    shop_cat_t,
  title_en    text NOT NULL,
  body_md_en  text NOT NULL,
  author_id   uuid REFERENCES staff_users(id),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 8. Alerts (push / email / WhatsApp), consent first
-- ---------------------------------------------------------------------
CREATE TABLE alert_subscriptions (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel        channel_t NOT NULL,
  address        text NOT NULL,                      -- email, E.164 phone, push endpoint
  locale         lang_t NOT NULL DEFAULT 'hi',
  filters        jsonb NOT NULL DEFAULT '{}'::jsonb, -- {"region":"india","levels":["state"],"states":["IN-MH"]}
  tournament_ids uuid[] NOT NULL DEFAULT '{}',       -- per-tournament reminders
  remind_before  interval[] NOT NULL DEFAULT '{3 days, 1 day}',
  consent_at     timestamptz NOT NULL,               -- explicit opt-in
  confirm_token  text UNIQUE,                        -- email double opt-in
  push_keys      jsonb,                              -- web push: {p256dh, auth}; address = endpoint
  confirmed_at   timestamptz,                        -- double opt-in / OTP
  unsubscribed_at timestamptz,
  UNIQUE (channel, address)
);
CREATE TABLE alert_deliveries (
  id              bigserial PRIMARY KEY,
  subscription_id uuid NOT NULL REFERENCES alert_subscriptions(id) ON DELETE CASCADE,
  window_id       uuid REFERENCES registration_windows(id) ON DELETE SET NULL,
  kind            text NOT NULL,                     -- 'closing_soon','opened','changed'
  sent_at         timestamptz NOT NULL DEFAULT now(),
  provider_msg_id text,
  status          text,
  UNIQUE (subscription_id, window_id, kind)          -- never send the same alert twice
);

-- ---------------------------------------------------------------------
-- 9. Quality: gap monitoring, link checks, audit trail
-- ---------------------------------------------------------------------
CREATE TABLE coverage_checks (                       -- daily gap-monitoring job
  id               bigserial PRIMARY KEY,
  run_at           timestamptz NOT NULL DEFAULT now(),
  reference_source uuid NOT NULL REFERENCES sources(id),  -- official calendar/results page
  expected_label   text NOT NULL,                    -- event or result found on that page
  expected_url     text,
  matched_entity   text,                             -- 'tournament:<uuid>' when found
  is_gap           boolean NOT NULL,
  resolved_by      uuid REFERENCES staff_users(id),
  resolved_at      timestamptz
);
CREATE INDEX coverage_open_gaps ON coverage_checks (run_at DESC) WHERE is_gap AND resolved_at IS NULL;

CREATE TABLE link_checks (
  id           bigserial PRIMARY KEY,
  url          text NOT NULL,
  checked_at   timestamptz NOT NULL DEFAULT now(),
  http_status  smallint,
  final_url    text,
  ok           boolean NOT NULL
);
CREATE INDEX link_checks_url ON link_checks (url, checked_at DESC);

-- Append-only audit trail for every edit to registration data.
CREATE TABLE audit_log (
  id           bigserial PRIMARY KEY,
  at           timestamptz NOT NULL DEFAULT now(),
  actor_id     uuid REFERENCES staff_users(id),      -- NULL = automated job
  actor_kind   text NOT NULL CHECK (actor_kind IN ('staff','job')),
  table_name   text NOT NULL,
  row_id       text NOT NULL,
  action       text NOT NULL CHECK (action IN ('insert','update','delete','verify','reject')),
  before       jsonb,
  after        jsonb,
  reason       text
);
CREATE INDEX audit_row ON audit_log (table_name, row_id, at DESC);

CREATE OR REPLACE FUNCTION audit_trigger() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  actor uuid := nullif(current_setting('app.actor_id', true), '')::uuid;
  j     jsonb := COALESCE(to_jsonb(NEW), to_jsonb(OLD));
  rid   text  := COALESCE(j->>'id', concat_ws(':', j->>'organisation_id', j->>'host'));
BEGIN
  INSERT INTO audit_log (actor_id, actor_kind, table_name, row_id, action, before, after, reason)
  VALUES (actor,
          CASE WHEN actor IS NULL THEN 'job' ELSE 'staff' END,
          TG_TABLE_NAME,
          rid,
          lower(TG_OP),
          CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END,
          CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END,
          nullif(current_setting('app.reason', true), ''));
  RETURN COALESCE(NEW, OLD);
END $$;

CREATE TRIGGER audit_registration_windows
  AFTER INSERT OR UPDATE OR DELETE ON registration_windows
  FOR EACH ROW EXECUTE FUNCTION audit_trigger();
CREATE TRIGGER audit_tournaments
  AFTER INSERT OR UPDATE OR DELETE ON tournaments
  FOR EACH ROW EXECUTE FUNCTION audit_trigger();
CREATE TRIGGER audit_official_hosts
  AFTER INSERT OR UPDATE OR DELETE ON official_hosts
  FOR EACH ROW EXECUTE FUNCTION audit_trigger();

-- The audit log cannot be edited or deleted by the application role.
CREATE OR REPLACE FUNCTION audit_is_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'audit_log is append-only'; END $$;
CREATE TRIGGER audit_no_update BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION audit_is_append_only();

-- Moving any verified window to 'changed_needs_review' happens automatically
-- when the daily re-check sees a different content hash.
CREATE OR REPLACE FUNCTION reg_flag_changes() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.verify_status = 'verified'
     AND OLD.content_hash IS NOT NULL                 -- first reading after verify sets the baseline
     AND NEW.content_hash IS DISTINCT FROM OLD.content_hash
     AND NEW.verify_status = 'verified' THEN
    NEW.verify_status := 'changed_needs_review';
    NEW.verified_method := NULL;
    NEW.verified_by := NULL;
    NEW.verified_at := NULL;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER reg_flag_changes BEFORE UPDATE ON registration_windows
  FOR EACH ROW EXECUTE FUNCTION reg_flag_changes();

-- ---------------------------------------------------------------------
-- Site settings editable from the admin panel
-- ---------------------------------------------------------------------
CREATE TABLE site_settings (
  key         text PRIMARY KEY,
  value       text NOT NULL,
  updated_by  uuid REFERENCES staff_users(id),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
INSERT INTO site_settings (key, value) VALUES
  ('closing_soon_window', '15 days');            -- approved 2026-12-11

CREATE OR REPLACE FUNCTION closing_soon_window() RETURNS interval LANGUAGE sql STABLE AS $$
  SELECT COALESCE((SELECT value::interval FROM site_settings WHERE key = 'closing_soon_window'),
                  interval '15 days')
$$;

-- ---------------------------------------------------------------------
-- 10. Public read model for the Registration tab
--     Status chip is computed, never stored, so it can't go stale.
-- ---------------------------------------------------------------------
CREATE VIEW public_registration AS
SELECT
  w.id, w.tournament_id, t.slug AS tournament_slug, t.name_original AS tournament_name,
  t.level, w.categories, t.region, t.country_code, t.state_code, t.venue,
  t.starts_on, t.ends_on, o.name AS organiser,
  w.opens_at, w.closes_at,
  CASE
    WHEN w.opens_at IS NOT NULL AND now() < w.opens_at          THEN 'upcoming'
    WHEN w.closes_at IS NOT NULL AND now() >= w.closes_at       THEN 'closed'
    WHEN w.closes_at IS NOT NULL AND w.closes_at - now() <= closing_soon_window() THEN 'closing_soon'
    WHEN w.closes_at IS NOT NULL OR w.opens_at IS NOT NULL      THEN 'open'
    ELSE 'dates_unverified'
  END AS status,
  w.entry_fee_amount, w.entry_fee_currency,
  CASE WHEN w.entry_fee_currency = 'INR' THEN w.entry_fee_amount
       ELSE round(w.entry_fee_amount * fx.rate, 0) END AS entry_fee_inr,
  fx.as_of AS fx_as_of,
  w.age_min, w.age_max, w.age_cutoff_date, w.eligibility_original, w.eligibility_lang,
  -- Register button only when the host is an approved official host
  CASE WHEN EXISTS (SELECT 1 FROM official_hosts h
                    WHERE h.organisation_id = t.organiser_id
                      AND h.host = w.registration_url_host)
       THEN w.registration_url END AS official_register_url,
  s.name AS source_name, s.favicon_url AS source_favicon, w.source_url,
  w.source_published_at, w.last_checked_at, w.verified_at, w.verified_method,
  w.verify_status
FROM registration_windows w
JOIN tournaments t   ON t.id = w.tournament_id
JOIN sources s       ON s.id = w.source_id
LEFT JOIN organisations o ON o.id = t.organiser_id
LEFT JOIN fx_rates fx     ON fx.id = w.fee_fx_rate_id
WHERE w.verify_status IN ('verified','changed_needs_review');
-- 'changed_needs_review' stays visible with a "Pending re-check" badge rather
-- than vanishing, so people don't lose a deadline while an admin reviews it.

-- 11. Tournament documents and event size order (migration 004)

DO $$ BEGIN
  CREATE TYPE doc_kind_t AS ENUM ('entry_form','prospectus','rules','schedule','circular','eligibility','other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS tournament_documents (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id  uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  kind           doc_kind_t NOT NULL DEFAULT 'other',
  title          text NOT NULL CHECK (length(title) BETWEEN 2 AND 200),
  url            text NOT NULL CHECK (url ~ '^https://'),
  url_host       text GENERATED ALWAYS AS (lower(substring(url from '^https?://([^/:]+)'))) STORED,
  file_type      text,                                  -- pdf, doc, xls, page
  -- 'suggested' = found on the official page by the scanner; shown publicly only once approved.
  status         text NOT NULL DEFAULT 'suggested' CHECK (status IN ('suggested','approved','hidden')),
  found_on       text,                                  -- page the scanner found it on
  added_by       uuid REFERENCES staff_users(id),
  approved_by    uuid REFERENCES staff_users(id),
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, url)
);
CREATE INDEX IF NOT EXISTS tournament_documents_t ON tournament_documents (tournament_id, status);

-- Bigger events first: professional tour, world, continental, Q School, national, opens, state, district.
CREATE OR REPLACE FUNCTION level_rank(l event_level_t) RETURNS int LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE l WHEN 'professional_tour' THEN 1 WHEN 'world' THEN 2 WHEN 'asian' THEN 3 WHEN 'q_school' THEN 4
                WHEN 'national' THEN 5 WHEN 'amateur_open' THEN 6 WHEN 'state' THEN 7 WHEN 'district' THEN 8 ELSE 9 END
$$;

-- Documents are registration data: every change goes into the audit trail.
DROP TRIGGER IF EXISTS audit_tournament_documents ON tournament_documents;
CREATE TRIGGER audit_tournament_documents
  AFTER INSERT OR UPDATE OR DELETE ON tournament_documents
  FOR EACH ROW EXECUTE FUNCTION audit_trigger();

-- 12. Tournament tracking (migration 005)

ALTER TABLE tournaments
  ADD COLUMN IF NOT EXISTS event_status      text NOT NULL DEFAULT 'scheduled'
    CHECK (event_status IN ('scheduled','postponed','cancelled','completed')),
  ADD COLUMN IF NOT EXISTS track_hash        text,          -- what the official sources looked like at the last extraction
  ADD COLUMN IF NOT EXISTS tracked_at        timestamptz,   -- last time the official sources were read
  ADD COLUMN IF NOT EXISTS auto_updated_at   timestamptz,   -- last time an extraction changed something
  ADD COLUMN IF NOT EXISTS track_error       text;          -- why the last tracking run couldn't finish

ALTER TABLE registration_windows
  ADD COLUMN IF NOT EXISTS auto_updated_at   timestamptz;

CREATE TABLE IF NOT EXISTS tournament_updates (
  id              bigserial PRIMARY KEY,
  tournament_id   uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  window_id       uuid REFERENCES registration_windows(id) ON DELETE CASCADE,
  field           text NOT NULL,                 -- 'starts_on', 'closes_at', 'entry_fee_amount', 'document', ...
  old_value       text,
  new_value       text,
  evidence_url    text,                          -- official page or document it was read from
  evidence_quote  text CHECK (char_length(evidence_quote) <= 400),
  quote_verified  boolean NOT NULL DEFAULT false,-- the quote was found word for word in that page's text
  -- applied: changed on the site; suggested: needs staff (new entry window, unverified tournament);
  -- reverted: staff undid it.
  status          text NOT NULL DEFAULT 'applied' CHECK (status IN ('applied','suggested','reverted')),
  actor           text NOT NULL DEFAULT 'auto' CHECK (actor IN ('auto','staff')),
  reverted_by     uuid REFERENCES staff_users(id),
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tournament_updates_t ON tournament_updates (tournament_id, created_at DESC);

-- 006: a poster or banner image for each tournament, taken from its official page
-- (og:image), shown on the tournament page. Only images hosted on the official site are kept.
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS image_url text
  CHECK (image_url IS NULL OR image_url ~ '^https://');

-- 007: tournaments go live straight from their source (no admin step).
-- A window published by a source has verified_method = 'source': the public page labels it
-- with that source and links to it. Admin verification still works if it is ever switched back on.
ALTER TABLE registration_windows DROP CONSTRAINT IF EXISTS registration_windows_verified_method_check;
ALTER TABLE registration_windows ADD CONSTRAINT registration_windows_verified_method_check
  CHECK (verified_method IN ('admin','auto','source'));
ALTER TABLE registration_windows DROP CONSTRAINT IF EXISTS registration_windows_check2;
ALTER TABLE registration_windows ADD CONSTRAINT registration_windows_live_check
  CHECK (verify_status <> 'verified' OR (verified_at IS NOT NULL AND (
          verified_method = 'source'
       OR (verified_method = 'admin' AND verified_by IS NOT NULL AND registration_url IS NOT NULL))));

-- How the details were read: 'rules' (text patterns) or 'claude'. Shown as a note on the page.
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS read_method text CHECK (read_method IN ('rules','claude','admin'));
-- The date the source first published it (the "announced" stage).
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS announced_at timestamptz;

-- A source-published window is simply re-read when its page changes; it isn't hidden for review.
CREATE OR REPLACE FUNCTION reg_flag_changes() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.verify_status = 'verified'
     AND OLD.verified_method = 'admin'
     AND OLD.content_hash IS NOT NULL
     AND NEW.content_hash IS DISTINCT FROM OLD.content_hash
     AND NEW.verify_status = 'verified' THEN
    NEW.verify_status := 'changed_needs_review';
    NEW.verified_method := NULL;
    NEW.verified_by := NULL;
    NEW.verified_at := NULL;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;

-- Public read model: adds the poster, event status, announcement date and how it was read.
-- The Register button shows for an approved official host, or, for a source-published window,
-- a link on the source's own site (or WPBSA SnookerScores for WPBSA-family sources).
DROP VIEW IF EXISTS public_registration;
CREATE VIEW public_registration AS
SELECT
  w.id, w.tournament_id, t.slug AS tournament_slug, t.name_original AS tournament_name,
  t.level, w.categories, t.region, t.country_code, t.state_code, t.venue,
  t.starts_on, t.ends_on, o.name AS organiser,
  w.opens_at, w.closes_at,
  CASE
    WHEN w.opens_at IS NOT NULL AND now() < w.opens_at          THEN 'upcoming'
    WHEN w.closes_at IS NOT NULL AND now() >= w.closes_at       THEN 'closed'
    WHEN w.closes_at IS NOT NULL AND w.closes_at - now() <= closing_soon_window() THEN 'closing_soon'
    WHEN w.closes_at IS NOT NULL OR w.opens_at IS NOT NULL      THEN 'open'
    ELSE 'dates_unverified'
  END AS status,
  w.entry_fee_amount, w.entry_fee_currency,
  CASE WHEN w.entry_fee_currency = 'INR' THEN w.entry_fee_amount
       ELSE round(w.entry_fee_amount * fx.rate, 0) END AS entry_fee_inr,
  fx.as_of AS fx_as_of,
  w.age_min, w.age_max, w.age_cutoff_date, w.eligibility_original, w.eligibility_lang,
  CASE WHEN EXISTS (SELECT 1 FROM official_hosts h
                    WHERE h.organisation_id = t.organiser_id AND h.host = w.registration_url_host)
         OR (w.verified_method = 'source' AND (
               regexp_replace(w.registration_url_host, '^www\.', '')
                 = regexp_replace(lower(substring(s.homepage_url from '^https?://([^/:]+)')), '^www\.', '')
            OR w.registration_url_host ~ '(^|\.)snookerscores\.net$'))
       THEN w.registration_url END AS official_register_url,
  s.name AS source_name, s.favicon_url AS source_favicon, w.source_url,
  w.source_published_at, w.last_checked_at, w.verified_at, w.verified_method,
  w.verify_status,
  t.image_url, t.event_status, COALESCE(t.announced_at, w.source_published_at, t.created_at) AS announced_at,
  t.read_method, s.is_official AS source_official
FROM registration_windows w
JOIN tournaments t   ON t.id = w.tournament_id
JOIN sources s       ON s.id = w.source_id
LEFT JOIN organisations o ON o.id = t.organiser_id
LEFT JOIN fx_rates fx     ON fx.id = w.fee_fx_rate_id
WHERE w.verify_status IN ('verified','changed_needs_review')
  AND t.verify_status = 'verified';

-- 008: Live scores. Running tournaments, their matches and players, read from
-- live-scoring services (snooker.org for the professional and WPBSA amateur tours,
-- CueScore for events scored there). Scores are stored as the service gives them.

CREATE TABLE IF NOT EXISTS live_events (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider           text NOT NULL CHECK (provider IN ('snookerorg','cuescore','wst')),
  external_id        text NOT NULL,
  slug               text NOT NULL UNIQUE,
  tournament_id      uuid REFERENCES tournaments(id) ON DELETE SET NULL,
  name               text NOT NULL,
  level              text,              -- same words as tournaments.level, where known
  tour               text,              -- main | q | seniors | women | amateur | other
  region             text NOT NULL DEFAULT 'global' CHECK (region IN ('india','global')),
  country            text,
  city               text,
  venue              text,
  starts_on          date,
  ends_on            date,
  timezone           text,
  sponsor            text,
  discipline         text,
  prizes             jsonb,             -- [{"round":"Winner","money":100000,"currency":"GBP"}]
  prize_currency     text,
  rounds             jsonb,             -- [{"no":1,"name":"Last 64","bestOf":7}]
  defending_champion text,
  official_url       text,
  source_url         text NOT NULL CHECK (source_url ~ '^https?://'),
  status             text NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming','running','finished')),
  winner             text,
  matches_checked_at timestamptz,
  details_checked_at timestamptz,
  error              text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, external_id)
);
CREATE INDEX IF NOT EXISTS live_events_dates ON live_events (starts_on, ends_on);

CREATE TABLE IF NOT EXISTS live_players (
  provider     text NOT NULL,
  external_id  text NOT NULL,
  name         text NOT NULL,
  country      text,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (provider, external_id)
);

CREATE TABLE IF NOT EXISTS live_matches (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id      uuid NOT NULL REFERENCES live_events(id) ON DELETE CASCADE,
  external_id   text NOT NULL,
  round_no      integer,
  round_name    text,
  match_no      integer,
  best_of       smallint,
  p1_id         text,
  p2_id         text,
  p1_name       text,
  p2_name       text,
  p1_country    text,
  p2_country    text,
  score1        smallint,
  score2        smallint,
  winner        smallint CHECK (winner IN (1,2)),
  frames        jsonb,                  -- [{"p1":72,"p2":10,"breaks1":[65],"breaks2":[]}]
  status        text NOT NULL DEFAULT 'scheduled'
                CHECK (status IN ('scheduled','live','on_break','finished','walkover','cancelled')),
  scheduled_at  timestamptz,
  estimated     boolean NOT NULL DEFAULT false,
  started_at    timestamptz,
  ended_at      timestamptz,
  table_no      text,
  session       text,
  note          text,
  live_url      text,
  details_url   text,
  video_url     text,
  source_mod_at timestamptz,
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, external_id)
);
CREATE INDEX IF NOT EXISTS live_matches_status ON live_matches (status);
CREATE INDEX IF NOT EXISTS live_matches_event ON live_matches (event_id, round_no, match_no);

-- When each service was last asked, so page views and cron share one polite pace.
CREATE TABLE IF NOT EXISTS live_polls (
  key        text PRIMARY KEY,
  polled_at  timestamptz NOT NULL,
  result     text
);

-- 009: prize fund and the organiser's own live-scores page, for tournaments whose scores
-- aren't read by a scoring service (shown on the Live scores page with a link out).
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS prize_fund numeric CHECK (prize_fund IS NULL OR prize_fund >= 0);
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS prize_currency text CHECK (prize_currency IS NULL OR prize_currency ~ '^[A-Z]{3}$');
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS live_scores_url text CHECK (live_scores_url IS NULL OR live_scores_url ~ '^https://');

-- 010: tournaments created or kept up to date from an official calendar (worldsnooker.com).
ALTER TABLE tournaments DROP CONSTRAINT IF EXISTS tournaments_read_method_check;
ALTER TABLE tournaments ADD CONSTRAINT tournaments_read_method_check CHECK (read_method = ANY (ARRAY['rules','claude','admin','calendar']));

-- 011: extra names a tournament goes by in news, videos and posts (e.g. "IBSF World Snooker
-- Championships" for the Bangkok junior, masters and 6-red event), used to link them to its card.
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS media_terms text[] NOT NULL DEFAULT '{}';
