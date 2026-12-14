-- 006: a poster or banner image for each tournament, taken from its official page
-- (og:image), shown on the tournament page. Only images hosted on the official site are kept.
ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS image_url text
  CHECK (image_url IS NULL OR image_url ~ '^https://');
