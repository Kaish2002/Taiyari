-- ==============================================================================
-- Rollback: 2026112902_harden_pyq_jobs_and_question_attempts_rls_rollback.sql
-- Restores admin-only policy safely (never restores {public} true).
-- ==============================================================================

BEGIN;

DROP POLICY IF EXISTS "Users insert own question_attempts" ON public.question_attempts;
CREATE POLICY "Users can insert own question_attempts"
  ON public.question_attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = public.current_user_profile_id());

COMMIT;
