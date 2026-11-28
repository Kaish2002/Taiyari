-- ==============================================================================
-- Migration: 2026112905_harden_views_and_function_search_paths.sql
-- Issue ID: TB-SEC-P1-001 + Mutable search_path Security Advisor lints
-- Purpose:
--   1. Convert public.v_admin_questions_status to security_invoker = true and
--      revoke direct anon/authenticated SELECT grants.
--   2. Pin search_path = public, pg_temp on all mutable-search-path functions.
-- ==============================================================================

BEGIN;

-- 1. Harden administrative view (TB-SEC-P1-001)
ALTER VIEW public.v_admin_questions_status SET (security_invoker = true);
REVOKE ALL ON public.v_admin_questions_status FROM anon, authenticated;

-- 2. Pin search_path on all remaining mutable-search-path functions
ALTER FUNCTION public.format_pyq_paper_admin_code(bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.format_question_admin_code(bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.protect_root_super_admin() SET search_path = public, pg_temp;
ALTER FUNCTION public.trg_assign_pyq_paper_admin_code() SET search_path = public, pg_temp;
ALTER FUNCTION public.trg_assign_question_admin_code() SET search_path = public, pg_temp;
ALTER FUNCTION public.trg_fn_enforce_mock_test_question_exam() SET search_path = public, pg_temp;
ALTER FUNCTION public.trg_fn_enforce_practice_set_question_exam() SET search_path = public, pg_temp;
ALTER FUNCTION public.trg_guard_admin_codes() SET search_path = public, pg_temp;
ALTER FUNCTION public.trg_enqueue_question_revision() SET search_path = public, pg_temp;

COMMIT;
