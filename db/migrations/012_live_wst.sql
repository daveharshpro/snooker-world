-- 012: live scores from the World Snooker Tour (wst.tv) for the professional tour.
-- WST replaces snooker.org for main-tour events, so those copies are removed (they are
-- only cached scores; the next live pass reads them again from WST).
ALTER TABLE live_events DROP CONSTRAINT IF EXISTS live_events_provider_check;
ALTER TABLE live_events ADD CONSTRAINT live_events_provider_check CHECK (provider IN ('snookerorg','cuescore','wst'));
DELETE FROM live_events WHERE provider = 'snookerorg' AND tour = 'main';
