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
