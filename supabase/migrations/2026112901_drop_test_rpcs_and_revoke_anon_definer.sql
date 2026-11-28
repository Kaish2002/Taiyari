-- ==============================================================================
-- Migration: 2026112901_drop_test_rpcs_and_revoke_anon_definer.sql
-- Issue ID: TB-SEC-P0-001
-- Purpose:
--   1. Drop all 5 unauthenticated *_for_test SECURITY DEFINER RPCs from public schema.
--   2. Revoke PUBLIC and anon EXECUTE privileges on internal, trigger, and
--      authenticated-only SECURITY DEFINER functions.
-- Dependencies: None (safe immediate containment).
-- ==============================================================================

BEGIN;

-- 1. Drop production-exposed test helper functions (TB-SEC-P0-001)
DROP FUNCTION IF EXISTS public.get_profile_for_test(uuid);
DROP FUNCTION IF EXISTS public.reset_profile_for_test(uuid);
DROP FUNCTION IF EXISTS public.save_user_onboarding_profile_for_test(uuid, date, text, text[]);
DROP FUNCTION IF EXISTS public.set_profile_target_exams_for_test(uuid, text[]);
DROP FUNCTION IF EXISTS public.start_test_attempt_for_test(uuid, uuid);

-- 2. Revoke PUBLIC, anon, and authenticated EXECUTE on internal/trigger SECURITY DEFINER functions
REVOKE ALL ON FUNCTION public.internal_refresh_user_summary(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_role_self_escalation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_enqueue_question_revision() FROM PUBLIC, anon, authenticated;

-- 3. Restrict admin activity logger to authenticated only (already checks current_user_profile_id / is_admin)
REVOKE ALL ON FUNCTION public.log_admin_activity(text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_admin_activity(text, text, text, jsonb) TO authenticated;

-- 4. Revoke anon EXECUTE on authenticated-only student lifecycle RPCs
REVOKE EXECUTE ON FUNCTION public.start_test_attempt(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_attempt_questions(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.save_test_answer(uuid, uuid, text, integer, boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.submit_test_attempt(uuid, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_attempt_percentile(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.record_question_revision_attempt(uuid, text, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.save_user_onboarding_profile(date, text, text[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.touch_streak(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.start_test_attempt(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_attempt_questions(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_test_answer(uuid, uuid, text, integer, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_test_attempt(uuid, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_attempt_percentile(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_question_revision_attempt(uuid, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_user_onboarding_profile(date, text, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.touch_streak(uuid) TO authenticated;

COMMIT;
