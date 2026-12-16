-- ============================================================================
-- Migration: 20261216000001_admin_app_totp_mfa.sql
-- Description: Application-level TOTP 2FA for administrators (Clerk-authenticated).
--
-- Clerk's free tier has no MFA, so administrators enrol a Google Authenticator /
-- Authy style TOTP factor managed by the app. The secret is stored AES-256-GCM
-- encrypted (key from the ADMIN_MFA_SECRET server env var) and recovery codes are
-- stored as SHA-256 hashes only.
--
-- Access: service_role only. RLS is enabled with NO policies, and all privileges
-- are revoked from anon/authenticated, so browsers can never read secrets.
--
-- Recovery: to reset an administrator's 2FA manually, run (as service role / SQL editor):
--   DELETE FROM public.admin_mfa_factors WHERE user_id = '<profiles.id>';
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.admin_mfa_factors (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  secret_ciphertext TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified')),
  recovery_code_hashes TEXT[] NOT NULL DEFAULT '{}'::text[],
  last_used_step BIGINT,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_mfa_factors ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admin_mfa_factors FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.admin_mfa_factors TO service_role;

COMMENT ON TABLE public.admin_mfa_factors IS
  'App-level TOTP factors for administrators. Service-role only; secrets are encrypted at rest.';

-- ----------------------------------------------------------------------------
-- 2FA-verified Clerk sessions.
-- A row is written (service role) by /api/admin/mfa/verify after a correct code,
-- keyed by the Clerk session id (the `sid` claim of the Clerk session token).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_mfa_sessions (
  clerk_session_id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_mfa_sessions_user ON public.admin_mfa_sessions(user_id);

ALTER TABLE public.admin_mfa_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_mfa_sessions FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.admin_mfa_sessions TO service_role;

-- ----------------------------------------------------------------------------
-- admin_mfa_satisfied(): database-level 2FA gate for the CALLER's own admin rights.
--
-- * Requests that are not end-user JWT requests (service_role, migrations, SQL editor)
--   are trusted and pass.
-- * Checks about a different user (e.g. "is the target a super admin?") pass, so
--   protective triggers keep working.
-- * Legacy Supabase Auth tokens carry an `aal` claim: require aal2.
-- * Clerk tokens: require an unexpired admin_mfa_sessions row for this Clerk session (`sid`).
--
-- Without this, a Clerk admin's password alone would grant admin writes through the
-- browser Supabase client, bypassing 2FA.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_mfa_satisfied(check_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_claims jsonb;
  v_role text;
BEGIN
  BEGIN
    v_claims := nullif(current_setting('request.jwt.claims', true), '')::jsonb;
  EXCEPTION WHEN OTHERS THEN
    v_claims := NULL;
  END;

  v_role := coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), v_claims->>'role');

  IF v_role IS DISTINCT FROM 'authenticated' THEN
    RETURN true;
  END IF;

  IF check_user_id IS DISTINCT FROM public.current_user_profile_id() THEN
    RETURN true;
  END IF;

  IF v_claims IS NULL THEN
    RETURN false;
  END IF;

  IF v_claims ? 'aal' THEN
    RETURN v_claims->>'aal' = 'aal2';
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.admin_mfa_sessions
    WHERE user_id = check_user_id
      AND clerk_session_id = v_claims->>'sid'
      AND expires_at > now()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_mfa_satisfied(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_mfa_satisfied(uuid) TO authenticated, service_role;

-- is_super_admin: same identity rules as 20261002_admin_identity_bridge + 2FA gate
CREATE OR REPLACE FUNCTION public.is_super_admin(check_user_id uuid DEFAULT public.current_user_profile_id())
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
BEGIN
  IF check_user_id IS NULL THEN
    RETURN false;
  END IF;

  IF NOT public.admin_mfa_satisfied(check_user_id) THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = check_user_id AND LOWER(email) = 'kaishmd2002@gmail.com'
  ) THEN
    RETURN true;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = check_user_id AND LOWER(email) = 'kaishmd2002@gmail.com'
  ) THEN
    RETURN true;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = check_user_id AND role_id = 'super_admin' AND status = 'active'
  );
END;
$$;

-- is_admin: same rules as 20261001_clerk_student_rls + 2FA gate
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid DEFAULT public.current_user_profile_id())
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF check_user_id IS NULL THEN
    RETURN false;
  END IF;

  IF NOT public.admin_mfa_satisfied(check_user_id) THEN
    RETURN false;
  END IF;

  IF public.is_super_admin(check_user_id) THEN
    RETURN true;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = check_user_id
      AND status = 'active'
      AND role_id IN ('super_admin', 'admin', 'moderator')
  );
END;
$$;

-- has_permission: same rules as 2026090401_admin_rbac_and_hero_cms + 2FA gate
CREATE OR REPLACE FUNCTION public.has_permission(check_user_id uuid, req_permission text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role TEXT;
BEGIN
  IF check_user_id IS NULL OR req_permission IS NULL THEN
    RETURN false;
  END IF;

  IF NOT public.admin_mfa_satisfied(check_user_id) THEN
    RETURN false;
  END IF;

  IF public.is_super_admin(check_user_id) THEN
    RETURN true;
  END IF;

  SELECT role_id INTO v_role
  FROM public.admin_users
  WHERE user_id = check_user_id AND status = 'active';

  IF v_role IS NULL THEN
    IF EXISTS (SELECT 1 FROM public.profiles WHERE id = check_user_id AND role = 'admin') THEN
      v_role := 'admin';
    ELSE
      RETURN false;
    END IF;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.admin_role_permissions
    WHERE role_id = v_role AND permission_id = req_permission
  );
END;
$$;

COMMIT;
