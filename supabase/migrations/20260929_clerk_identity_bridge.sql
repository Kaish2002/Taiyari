-- Migration: 20260929_clerk_identity_bridge.sql
-- Description: Non-destructive identity bridge between Clerk subject (string) and TaiyariBook profile (UUID).
-- Phase: 3A (Native Clerk <-> Supabase Integration Foundation)
-- Safety: Additive only; no data altered, no RLS modified, no cutover.

-- 1. Add clerk_user_id column to public.profiles if it does not already exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'clerk_user_id'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN clerk_user_id TEXT;
  END IF;
END $$;

-- 2. Ensure unique constraint on clerk_user_id (allows multiple NULLs in Postgres)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND conname = 'profiles_clerk_user_id_key'
  ) THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_clerk_user_id_key UNIQUE (clerk_user_id);
  END IF;
END $$;

-- 3. Create partial index for ultra-fast lookup of active Clerk users
CREATE INDEX IF NOT EXISTS idx_profiles_clerk_user_id
  ON public.profiles (clerk_user_id)
  WHERE clerk_user_id IS NOT NULL;

-- 4. Identity Resolution Helper Function
-- Resolves the Clerk subject (auth.jwt()->>'sub') to internal profiles.id (UUID)
-- Security Properties:
--   - STABLE: Tells query planner the result is fixed for the statement; enables statement-level caching across rows.
--   - SECURITY DEFINER: Executes with function creator privileges to safely query profiles without triggering recursive RLS.
--   - SET search_path = public, pg_temp: Prevents search_path injection vulnerabilities (CWE-426).
--   - Safe NULL handling: Returns NULL cleanly if unauthenticated, if sub is missing, or if no profile is matched.
CREATE OR REPLACE FUNCTION public.current_user_profile_id()
RETURNS uuid
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clerk_id text;
  v_profile_id uuid;
BEGIN
  -- 1. Extract Clerk subject (sub claim) from current request JWT
  -- Check request.jwt.claim.sub first (set by PostgREST / Supabase auth engine)
  v_clerk_id := nullif(current_setting('request.jwt.claim.sub', true), '');

  -- Fallback to auth.jwt() function if request setting is not populated directly
  IF v_clerk_id IS NULL THEN
    BEGIN
      v_clerk_id := auth.jwt()->>'sub';
    EXCEPTION WHEN OTHERS THEN
      v_clerk_id := NULL;
    END;
  END IF;

  -- 2. If no subject exists in token (anonymous or invalid), return NULL safely
  IF v_clerk_id IS NULL THEN
    RETURN NULL;
  END IF;

  -- 3. Resolve profile UUID from clerk_user_id
  SELECT id INTO v_profile_id
  FROM public.profiles
  WHERE clerk_user_id = v_clerk_id
  LIMIT 1;

  RETURN v_profile_id;
END;
$$;

-- 5. Grant execute permissions to standard Supabase roles
GRANT EXECUTE ON FUNCTION public.current_user_profile_id() TO anon, authenticated, service_role;
