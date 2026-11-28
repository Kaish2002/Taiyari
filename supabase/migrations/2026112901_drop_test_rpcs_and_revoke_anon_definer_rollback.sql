-- ==============================================================================
-- Rollback: 2026112901_drop_test_rpcs_and_revoke_anon_definer_rollback.sql
-- Note: Intentionally does NOT restore *_for_test functions in production.
-- Only restores authenticated/anon EXECUTE grants if required during emergency rollback.
-- ==============================================================================

BEGIN;

GRANT EXECUTE ON FUNCTION public.start_test_attempt(uuid) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_attempt_questions(uuid) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.save_test_answer(uuid, uuid, text, integer, boolean) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.submit_test_attempt(uuid, jsonb) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_attempt_percentile(uuid) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.record_question_revision_attempt(uuid, text, integer) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.save_user_onboarding_profile(date, text, text[]) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.touch_streak(uuid) TO authenticated, anon;

COMMIT;
