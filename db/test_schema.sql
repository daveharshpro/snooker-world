-- Behaviour tests for schema.sql. All rows are throwaway test fixtures
-- (example.test hosts) and the whole run is rolled back.
-- Run: psql -v ON_ERROR_STOP=1 -f db/schema.sql && psql -f db/test_schema.sql
\set ON_ERROR_ROLLBACK on
BEGIN;

INSERT INTO staff_users (id, email, display_name, role)
VALUES ('00000000-0000-0000-0000-000000000001', 'admin@example.test', 'Test Admin', 'admin');

-- T1: an official source cannot be active before a manual URL check (expect ERROR)
INSERT INTO sources (slug, name, kind, homepage_url, region, is_official)
VALUES ('t1', 'Fixture Federation', 'official_body', 'https://fed.example.test', 'india', true);

INSERT INTO sources (id, slug, name, kind, homepage_url, region, is_official, url_verified_by, url_verified_at)
VALUES ('00000000-0000-0000-0000-0000000000a1', 'fixture-fed', 'Fixture Federation', 'official_body',
        'https://fed.example.test', 'india', true, '00000000-0000-0000-0000-000000000001', now());
INSERT INTO organisations (id, name, region, source_id)
VALUES ('00000000-0000-0000-0000-0000000000b1', 'Fixture Federation', 'india', '00000000-0000-0000-0000-0000000000a1');
INSERT INTO official_hosts (organisation_id, host, added_by)
VALUES ('00000000-0000-0000-0000-0000000000b1', 'entries.fed.example.test', '00000000-0000-0000-0000-000000000001');
INSERT INTO tournaments (id, slug, name_original, level, region, organiser_id)
VALUES ('00000000-0000-0000-0000-0000000000c1', 'fixture-open', 'Fixture Open', 'state', 'india',
        '00000000-0000-0000-0000-0000000000b1');

-- T2: detected window, then try to mark verified without an admin (expect ERROR)
INSERT INTO registration_windows (id, tournament_id, opens_at, closes_at, registration_url, source_id, source_url, content_hash)
VALUES ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000c1',
        now() - interval '2 days', now() + interval '3 days',
        'https://entries.fed.example.test/form', '00000000-0000-0000-0000-0000000000a1',
        'https://fed.example.test/notice', 'h1');
UPDATE registration_windows SET verify_status = 'verified' WHERE id = '00000000-0000-0000-0000-0000000000d1';

-- T3: admin verifies (expect OK) and the view shows status closing_soon + Register URL
SET app.actor_id = '00000000-0000-0000-0000-000000000001';
UPDATE registration_windows
   SET verify_status = 'verified', verified_method = 'admin',
       verified_by = '00000000-0000-0000-0000-000000000001', verified_at = now()
 WHERE id = '00000000-0000-0000-0000-0000000000d1';
SELECT 'T3' AS test, status, official_register_url FROM public_registration;

-- T4: daily re-check sees changed content -> flips to changed_needs_review
RESET app.actor_id;
UPDATE registration_windows SET content_hash = 'h2' WHERE id = '00000000-0000-0000-0000-0000000000d1';
SELECT 'T4' AS test, verify_status, verified_by IS NULL AS cleared FROM registration_windows;

-- T5: a non-official host is never shown as the Register button
UPDATE registration_windows SET registration_url = 'https://some-aggregator.example.test/x'
 WHERE id = '00000000-0000-0000-0000-0000000000d1';
SELECT 'T5' AS test, official_register_url IS NULL AS register_hidden FROM public_registration;

-- T6: http:// registration links are rejected (expect ERROR)
UPDATE registration_windows SET registration_url = 'http://entries.fed.example.test/form';

-- T7: audit trail recorded staff + job edits, and cannot be altered (expect ERROR on delete)
SELECT 'T7' AS test, table_name, action, actor_kind, count(*) FROM audit_log GROUP BY 1,2,3,4 ORDER BY 2,3,4;
DELETE FROM audit_log;

-- T8: duplicate canonical URL rejected (expect one OK, one ERROR)
INSERT INTO items (source_id, type, url, canonical_url, title_original, language, region)
VALUES ('00000000-0000-0000-0000-0000000000a1','news','https://fed.example.test/a?utm=1',
        'https://fed.example.test/a','Fixture headline','en','india');
INSERT INTO items (source_id, type, url, canonical_url, title_original, language, region)
VALUES ('00000000-0000-0000-0000-0000000000a1','news','https://fed.example.test/a?utm=2',
        'https://fed.example.test/a','Fixture headline','en','india');

-- T10: Closing Soon uses the 15-day setting (deadline 10 days out = closing_soon, 20 days = open)
UPDATE registration_windows SET registration_url = 'https://entries.fed.example.test/form',
       closes_at = now() + interval '10 days';
SELECT 'T10a' AS test, status FROM public_registration;
UPDATE registration_windows SET closes_at = now() + interval '20 days';
SELECT 'T10b' AS test, status FROM public_registration;

-- T9: title similarity works for clustering
SELECT 'T9' AS test, round(similarity('Fixture player makes 147 at Fixture Open',
                                       'Fixture Open: player makes a 147')::numeric, 2) AS sim;
ROLLBACK;
