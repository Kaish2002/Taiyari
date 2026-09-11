-- ==============================================================================
-- 20260831_audit_fix_test_attempts_update_guard.sql
-- Fix P0-2 #2: Restore the status='in_progress' guard on test_attempts UPDATE.
--
-- Context: 20260829_030_harden_attempt_and_user_rls.sql created
-- "attempts_update_own_in_progress" which restricted a user's own UPDATE to
-- attempts still in progress (status = 'in_progress'). Later,
-- 20260830_fix_user_performance_and_tracking.sql replaced it with a broader
-- "attempts_update_own" policy that dropped the status guard, letting a user
-- UPDATE their own attempts even after submission.
--
-- This re-establishes the guard so that:
--   * A user may only UPDATE their own attempts while they are in_progress.
--   * Submitted/timed_out attempts are immutable to the owning user (they are
--     written exclusively by the SECURITY DEFINER submit_test_attempt RPC,
--     which bypasses RLS).
--   * Admin UPDATE access is preserved via the separate "Admin manage
--     test_attempts" policy.
-- ==============================================================================

DROP POLICY IF EXISTS "attempts_update_own" ON public.test_attempts;

-- Guarded user UPDATE: only while the attempt is still in progress.
CREATE POLICY "attempts_update_own" ON public.test_attempts
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND status = 'in_progress')
  WITH CHECK (auth.uid() = user_id);
