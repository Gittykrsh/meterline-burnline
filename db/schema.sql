-- Burnline database schema (PostgreSQL / Neon Serverless)

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Public fields (safe to render on /r/[id])
  workload_json JSONB NOT NULL,
  summary_json JSONB NOT NULL,
  -- Private fields (NEVER returned from public report queries or /r/[id])
  email TEXT NOT NULL,
  company TEXT,
  role TEXT,
  spend_band TEXT,
  alert_opt_in BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports (created_at DESC);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  request_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS llm_daily_spend (
  spend_date DATE PRIMARY KEY,
  spent_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
  request_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS review_requests (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  slot TEXT NOT NULL,
  name TEXT,
  email TEXT NOT NULL,
  spend_band TEXT,
  notes TEXT,
  report_id TEXT
);

CREATE INDEX IF NOT EXISTS idx_review_requests_created_at ON review_requests (created_at DESC);
