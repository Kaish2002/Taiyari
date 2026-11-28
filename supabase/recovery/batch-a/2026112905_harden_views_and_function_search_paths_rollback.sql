-- ==============================================================================
-- Rollback: 2026112905_harden_views_and_function_search_paths_rollback.sql
-- ==============================================================================

BEGIN;

ALTER VIEW public.v_admin_questions_status SET (security_invoker = false);
GRANT SELECT ON public.v_admin_questions_status TO authenticated;

ALTER FUNCTION public.format_pyq_paper_admin_code(bigint) RESET search_path;
ALTER FUNCTION public.format_question_admin_code(bigint) RESET search_path;
ALTER FUNCTION public.protect_root_super_admin() RESET search_path;
ALTER FUNCTION public.trg_assign_pyq_paper_admin_code() RESET search_path;
ALTER FUNCTION public.trg_assign_question_admin_code() RESET search_path;
ALTER FUNCTION public.trg_fn_enforce_mock_test_question_exam() RESET search_path;
ALTER FUNCTION public.trg_fn_enforce_practice_set_question_exam() RESET search_path;
ALTER FUNCTION public.trg_guard_admin_codes() RESET search_path;

COMMIT;
