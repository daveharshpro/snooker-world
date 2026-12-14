-- 010: tournaments created or kept up to date from an official calendar (worldsnooker.com).
ALTER TABLE tournaments DROP CONSTRAINT IF EXISTS tournaments_read_method_check;
ALTER TABLE tournaments ADD CONSTRAINT tournaments_read_method_check CHECK (read_method = ANY (ARRAY['rules','claude','admin','calendar']));
