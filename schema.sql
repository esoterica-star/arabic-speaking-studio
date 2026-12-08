-- Arabic Speaking Studio with Tahir — D1 schema
--
-- The worker also creates these tables on first request (ensureSchema() in
-- worker.js), so this file is optional. Run it when you want the database to
-- exist and be inspectable before the first deploy:
--
--   npx wrangler d1 execute tahir-arabic-studio --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS content (
  id TEXT PRIMARY KEY,
  doc TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS discovery_submissions (
  id TEXT PRIMARY KEY,
  form_id TEXT NOT NULL,
  form_title TEXT NOT NULL,
  client_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  answers TEXT NOT NULL,
  submitted_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new'
);

CREATE INDEX IF NOT EXISTS discovery_submissions_submitted_at
  ON discovery_submissions(submitted_at DESC);
