-- Run this in Supabase -> SQL Editor (make sure you are in the SAME project as your SUPABASE_URL!)

CREATE TABLE IF NOT EXISTS public.fuzzmade_state (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.fuzzmade_state DISABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.fuzzmade_state TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
