-- Only needed if you use SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY without POSTGRES_URL.
-- If you connect Supabase via Vercel Storage (which sets POSTGRES_URL), this table is created automatically!

CREATE TABLE IF NOT EXISTS fuzzmade_state (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
