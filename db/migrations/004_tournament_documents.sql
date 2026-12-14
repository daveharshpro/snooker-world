-- Tournament documents (entry forms, prospectus, rules…) and a size order for event levels.
BEGIN;

DO $$ BEGIN
  CREATE TYPE doc_kind_t AS ENUM ('entry_form','prospectus','rules','schedule','circular','eligibility','other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS tournament_documents (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id  uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  kind           doc_kind_t NOT NULL DEFAULT 'other',
  title          text NOT NULL CHECK (length(title) BETWEEN 2 AND 200),
  url            text NOT NULL CHECK (url ~ '^https://'),
  url_host       text GENERATED ALWAYS AS (lower(substring(url from '^https?://([^/:]+)'))) STORED,
  file_type      text,                                  -- pdf, doc, xls, page
  -- 'suggested' = found on the official page by the scanner; shown publicly only once approved.
  status         text NOT NULL DEFAULT 'suggested' CHECK (status IN ('suggested','approved','hidden')),
  found_on       text,                                  -- page the scanner found it on
  added_by       uuid REFERENCES staff_users(id),
  approved_by    uuid REFERENCES staff_users(id),
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, url)
);
CREATE INDEX IF NOT EXISTS tournament_documents_t ON tournament_documents (tournament_id, status);

-- Bigger events first: professional tour, world, continental, Q School, national, opens, state, district.
CREATE OR REPLACE FUNCTION level_rank(l event_level_t) RETURNS int LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE l WHEN 'professional_tour' THEN 1 WHEN 'world' THEN 2 WHEN 'asian' THEN 3 WHEN 'q_school' THEN 4
                WHEN 'national' THEN 5 WHEN 'amateur_open' THEN 6 WHEN 'state' THEN 7 WHEN 'district' THEN 8 ELSE 9 END
$$;

-- Documents are registration data: every change goes into the audit trail.
DROP TRIGGER IF EXISTS audit_tournament_documents ON tournament_documents;
CREATE TRIGGER audit_tournament_documents
  AFTER INSERT OR UPDATE OR DELETE ON tournament_documents
  FOR EACH ROW EXECUTE FUNCTION audit_trigger();

COMMIT;
