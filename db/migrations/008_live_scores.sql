-- 008: Live scores. Running tournaments, their matches and players, read from
-- live-scoring services (snooker.org for the professional and WPBSA amateur tours,
-- CueScore for events scored there). Scores are stored as the service gives them.

CREATE TABLE IF NOT EXISTS live_events (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider           text NOT NULL CHECK (provider IN ('snookerorg','cuescore')),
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
