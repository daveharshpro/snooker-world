-- Picture shown on a news tile. Linked from the publisher, never copied.
ALTER TABLE items ADD COLUMN IF NOT EXISTS image_url text;
