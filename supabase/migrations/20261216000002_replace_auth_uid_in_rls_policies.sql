-- ============================================================================
-- Migration: 20261216000002_replace_auth_uid_in_rls_policies.sql
-- Description: Make every remaining RLS policy Clerk-compatible.
--
-- Why: the browser now sends Clerk session tokens to Supabase (Third-Party Auth).
-- A Clerk token's `sub` is "user_..." which is not a UUID, so any policy that calls
-- auth.uid() fails with:  invalid input syntax for type uuid: "user_..."
-- That breaks admin writes (question options, mock-test questions, current-affairs
-- quizzes, notifications, PYQ jobs, storage uploads) and some student writes
-- (test attempts / answers, question attempts).
--
-- Fix: rewrite auth.uid() -> public.current_user_profile_id() in every policy that
-- still uses it, read from the LIVE catalog (pg_policies), so policies created in the
-- dashboard and not present in migrations are covered too.
-- current_user_profile_id() resolves Clerk subs via profiles.clerk_user_id and legacy
-- Supabase subs via profiles.id, so legacy logins behave exactly as before.
--
-- Safe to re-run: policies without auth.uid() are untouched. Each policy is altered
-- independently; any that cannot be altered (e.g. storage.objects when the SQL editor
-- role is not its owner) are reported with RAISE NOTICE and skipped.
-- ============================================================================

DO $$
DECLARE
  r record;
  v_using text;
  v_check text;
  v_sql text;
  v_done int := 0;
  v_failed int := 0;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname IN ('public', 'storage')
      AND (coalesce(qual, '') LIKE '%auth.uid()%' OR coalesce(with_check, '') LIKE '%auth.uid()%')
  LOOP
    v_using := replace(r.qual, 'auth.uid()', 'public.current_user_profile_id()');
    v_check := replace(r.with_check, 'auth.uid()', 'public.current_user_profile_id()');

    v_sql := format('ALTER POLICY %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
    IF v_using IS NOT NULL AND r.cmd <> 'INSERT' THEN
      v_sql := v_sql || format(' USING (%s)', v_using);
    END IF;
    IF v_check IS NOT NULL AND r.cmd NOT IN ('SELECT', 'DELETE') THEN
      v_sql := v_sql || format(' WITH CHECK (%s)', v_check);
    END IF;

    BEGIN
      EXECUTE v_sql;
      v_done := v_done + 1;
      RAISE NOTICE 'updated: %.% "%"', r.schemaname, r.tablename, r.policyname;
    EXCEPTION WHEN OTHERS THEN
      v_failed := v_failed + 1;
      RAISE NOTICE 'SKIPPED (%): %.% "%"', SQLERRM, r.schemaname, r.tablename, r.policyname;
    END;
  END LOOP;

  RAISE NOTICE 'auth.uid() policy rewrite complete: % updated, % skipped', v_done, v_failed;
END $$;

-- Verification (run separately; should return 0 rows once everything is updated):
--   SELECT schemaname, tablename, policyname
--   FROM pg_policies
--   WHERE schemaname IN ('public','storage')
--     AND (coalesce(qual,'') LIKE '%auth.uid()%' OR coalesce(with_check,'') LIKE '%auth.uid()%');
