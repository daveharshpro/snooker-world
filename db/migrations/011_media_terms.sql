-- 011: extra names a tournament goes by in news, videos and posts (e.g. "IBSF World Snooker
-- Championships" for the Bangkok junior, masters and 6-red event), used to link them to its card.
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS media_terms text[] NOT NULL DEFAULT '{}';
