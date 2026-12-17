-- Run this once in Supabase -> SQL Editor if connecting with SUPABASE_URL + SUPABASE_ANON_KEY (or SERVICE_ROLE_KEY).
-- (If using POSTGRES_URL instead, this table is created automatically!)

CREATE TABLE IF NOT EXISTS fuzzmade_state (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Allows server-side access even if SUPABASE_ANON_KEY is used
ALTER TABLE fuzzmade_state DISABLE ROW LEVEL SECURITY;
