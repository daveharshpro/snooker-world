-- 013: English is now the site's default language.
ALTER TABLE alert_subscriptions ALTER COLUMN locale SET DEFAULT 'en';
