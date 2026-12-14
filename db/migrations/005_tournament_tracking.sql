-- Tournament tracking: the portal re-reads each tournament's official pages and documents,
-- extracts the details, and keeps the tournament up to date. Every change is logged here.
BEGIN;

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

COMMIT;
