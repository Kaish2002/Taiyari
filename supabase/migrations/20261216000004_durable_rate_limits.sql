-- =============================================================================
-- Durable (database-backed) rate limiting
-- =============================================================================
-- The app's in-memory limiter resets on every serverless cold start and is not
-- shared between instances. This table stores counters in Postgres instead.
-- Service role only: RLS enabled with no policies, no grants to anon/authenticated.
-- Safe to re-run.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.security_rate_limits (
  key TEXT PRIMARY KEY,
  attempts INT NOT NULL DEFAULT 0,
  reset_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.security_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.security_rate_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.security_rate_limits TO service_role;

CREATE INDEX IF NOT EXISTS idx_security_rate_limits_reset_at ON public.security_rate_limits(reset_at);

-- Atomically record one failed attempt; starts a new window if the old one expired.
CREATE OR REPLACE FUNCTION public.security_rate_limit_hit(p_key TEXT, p_window_seconds INT)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_attempts INT;
BEGIN
  INSERT INTO public.security_rate_limits AS r (key, attempts, reset_at, updated_at)
  VALUES (p_key, 1, NOW() + make_interval(secs => p_window_seconds), NOW())
  ON CONFLICT (key) DO UPDATE SET
    attempts = CASE WHEN r.reset_at < NOW() THEN 1 ELSE r.attempts + 1 END,
    reset_at = CASE WHEN r.reset_at < NOW() THEN NOW() + make_interval(secs => p_window_seconds) ELSE r.reset_at END,
    updated_at = NOW()
  RETURNING attempts INTO v_attempts;

  -- Opportunistic cleanup of long-expired rows.
  DELETE FROM public.security_rate_limits WHERE reset_at < NOW() - INTERVAL '1 day';

  RETURN v_attempts;
END;
$$;

REVOKE ALL ON FUNCTION public.security_rate_limit_hit(TEXT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.security_rate_limit_hit(TEXT, INT) TO service_role;
