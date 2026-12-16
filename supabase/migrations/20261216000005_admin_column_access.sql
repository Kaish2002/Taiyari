-- =============================================================================
-- Admin pages could not read some question / PYQ paper columns
-- =============================================================================
-- 20260912_phase1_safety_and_bilingual_hardening.sql replaced table-level
-- SELECT on public.questions and public.pyq_papers with a column list (to keep
-- admin_code away from students). Columns added later were never granted, and
-- the admin panel's browser client runs as `authenticated`, so admin queries
-- that touch them (or use select('*') / insert(...).select()) fail with
-- "permission denied".
--
-- 1. Grant the non-sensitive columns (job_id, is_archived, archived_at).
-- 2. Keep admin_code hidden from students; admins read it through
--    admin_get_admin_codes(), which requires is_admin() (and so verified 2FA).
-- Safe to re-run.
-- =============================================================================

GRANT SELECT (job_id) ON public.questions TO anon, authenticated;
GRANT SELECT (job_id, is_archived, archived_at) ON public.pyq_papers TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_get_admin_codes(p_table TEXT, p_ids UUID[])
RETURNS TABLE (id UUID, admin_code TEXT)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin(public.current_user_profile_id()) THEN
    RAISE EXCEPTION 'Unauthorized: admin privileges required.' USING ERRCODE = '42501';
  END IF;

  IF p_table = 'questions' THEN
    RETURN QUERY SELECT q.id, q.admin_code::TEXT FROM public.questions q WHERE q.id = ANY(p_ids);
  ELSIF p_table = 'pyq_papers' THEN
    RETURN QUERY SELECT p.id, p.admin_code::TEXT FROM public.pyq_papers p WHERE p.id = ANY(p_ids);
  ELSE
    RAISE EXCEPTION 'Unsupported table: %', p_table;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_admin_codes(TEXT, UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_admin_codes(TEXT, UUID[]) TO authenticated, service_role;

-- Verification (run separately; every column should be true for job_id/is_archived, false for admin_code):
--   SELECT has_column_privilege('authenticated','public.questions','job_id','SELECT'),
--          has_column_privilege('authenticated','public.pyq_papers','is_archived','SELECT'),
--          has_column_privilege('authenticated','public.questions','admin_code','SELECT');
