-- 009: prize fund and the organiser's own live-scores page, for tournaments whose scores
-- aren't read by a scoring service (shown on the Live scores page with a link out).
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS prize_fund numeric CHECK (prize_fund IS NULL OR prize_fund >= 0);
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS prize_currency text CHECK (prize_currency IS NULL OR prize_currency ~ '^[A-Z]{3}$');
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS live_scores_url text CHECK (live_scores_url IS NULL OR live_scores_url ~ '^https://');
