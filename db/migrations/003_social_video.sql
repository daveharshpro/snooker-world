-- Social and Videos pages: two more platforms and an index for their lists.
-- Run once on a database created before 12 Dec 2026:
--   psql "$DATABASE_URL" -f db/migrations/003_social_video.sql
ALTER TYPE platform_t ADD VALUE IF NOT EXISTS 'bluesky';
ALTER TYPE platform_t ADD VALUE IF NOT EXISTS 'tiktok';
CREATE INDEX IF NOT EXISTS items_media ON items (type, published_at DESC) WHERE type IN ('video', 'social_post');
