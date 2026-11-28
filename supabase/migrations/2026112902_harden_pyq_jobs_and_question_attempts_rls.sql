-- ==============================================================================
-- Migration: 2026112902_harden_pyq_jobs_and_question_attempts_rls.sql
-- Issue IDs: TB-SEC-P0-002, TB-SEC-P0-003
-- Purpose:
--   1. Remove unrestricted {public} ALL policy on public.pyq_processing_jobs.
--   2. Restrict public.question_attempts INSERT to authenticated owner with
--      valid published question reference.
-- ==============================================================================

BEGIN;

-- 1. Harden public.pyq_processing_jobs (TB-SEC-P0-002)
DROP POLICY IF EXISTS "Allow service and admin manage PYQ processing jobs" ON public.pyq_processing_jobs;
DROP POLICY IF EXISTS "Admins manage pyq_processing_jobs" ON public.pyq_processing_jobs;

CREATE POLICY "Admins manage pyq_processing_jobs"
  ON public.pyq_processing_jobs
  FOR ALL
  TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- 2. Harden public.question_attempts INSERT (TB-SEC-P0-003)
DROP POLICY IF EXISTS "Users can insert own question_attempts" ON public.question_attempts;
DROP POLICY IF EXISTS "Users insert own question_attempts" ON public.question_attempts;

CREATE POLICY "Users insert own question_attempts"
  ON public.question_attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = public.current_user_profile_id()
    AND EXISTS (
      SELECT 1
      FROM public.questions q
      WHERE q.id = question_id
        AND q.status = 'published'
    )
  );

COMMIT;
