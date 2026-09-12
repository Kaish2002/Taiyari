-- 20260921_fix_clear_bank_safeupdate.sql
-- Fix admin_clear_all_questions() procedure for safeupdate compatibility
-- Adds explicit WHERE clauses to all bulk DELETE and COUNT operations to satisfy PostgreSQL safeupdate extension.
-- Retains strict SECURITY DEFINER, search_path = public, pg_temp, internal admin check, and service_role execution.

CREATE OR REPLACE FUNCTION public.admin_clear_all_questions()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller_role TEXT := current_setting('request.jwt.claim.role', true);
  v_actor_id UUID := auth.uid();
  v_questions_count INT := 0;
  v_options_count INT := 0;
  v_mock_links_count INT := 0;
  v_practice_links_count INT := 0;
  v_ca_links_count INT := 0;
  v_reports_count INT := 0;
  v_test_answers_count INT := 0;
  v_attempts_count INT := 0;
  v_revisions_count INT := 0;
  v_bookmarks_count INT := 0;
  v_result JSONB;
BEGIN
  -- Defense-in-depth: if invoked from an authenticated user context directly, assert is_admin
  IF v_caller_role = 'authenticated' THEN
    IF v_actor_id IS NULL OR NOT public.is_admin(v_actor_id) THEN
      RAISE EXCEPTION 'Unauthorized: Administrator privileges required to clear question bank.';
    END IF;
  END IF;

  -- 1. Count records before deletion with explicit WHERE clauses
  SELECT COUNT(*) INTO v_questions_count FROM public.questions WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_options_count FROM public.question_options WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_mock_links_count FROM public.mock_test_questions WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_practice_links_count FROM public.practice_set_questions WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_ca_links_count FROM public.current_affairs_quiz_questions WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_reports_count FROM public.question_reports WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_test_answers_count FROM public.test_answers WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_attempts_count FROM public.question_attempts WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_revisions_count FROM public.user_question_revision WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_bookmarks_count FROM public.bookmarks WHERE content_type = 'question' AND id IS NOT NULL;

  -- 2. Delete question bookmarks (polymorphic relation)
  DELETE FROM public.bookmarks WHERE content_type = 'question' AND id IS NOT NULL;

  -- 3. Delete from questions table with explicit WHERE clause to satisfy safeupdate
  DELETE FROM public.questions WHERE id IS NOT NULL;

  -- 4. Clean up any orphaned child records if foreign key didn't cascade for any reason
  DELETE FROM public.question_options WHERE id IS NOT NULL;
  DELETE FROM public.mock_test_questions WHERE id IS NOT NULL;
  DELETE FROM public.practice_set_questions WHERE id IS NOT NULL;
  DELETE FROM public.current_affairs_quiz_questions WHERE id IS NOT NULL;
  DELETE FROM public.question_reports WHERE id IS NOT NULL;
  DELETE FROM public.test_answers WHERE id IS NOT NULL;
  DELETE FROM public.question_attempts WHERE id IS NOT NULL;
  DELETE FROM public.user_question_revision WHERE id IS NOT NULL;

  -- 5. Reset question sequence so future imports start fresh
  IF EXISTS (SELECT 1 FROM pg_sequences WHERE schemaname = 'public' AND sequencename = 'question_admin_code_seq') THEN
    PERFORM setval('public.question_admin_code_seq', 1, false);
  END IF;

  -- 6. Construct JSON summary
  v_result := jsonb_build_object(
    'success', true,
    'deleted_questions', v_questions_count,
    'deleted_options', v_options_count,
    'deleted_mock_links', v_mock_links_count,
    'deleted_practice_links', v_practice_links_count,
    'deleted_ca_links', v_ca_links_count,
    'deleted_reports', v_reports_count,
    'deleted_test_answers', v_test_answers_count,
    'deleted_attempts', v_attempts_count,
    'deleted_revisions', v_revisions_count,
    'deleted_bookmarks', v_bookmarks_count,
    'cleared_at', clock_timestamp()
  );

  RETURN v_result;
END;
$$;

-- Revoke execute from all untrusted roles
REVOKE ALL ON FUNCTION public.admin_clear_all_questions() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_clear_all_questions() FROM anon;
REVOKE ALL ON FUNCTION public.admin_clear_all_questions() FROM authenticated;

-- Grant execute exclusively to service_role
GRANT EXECUTE ON FUNCTION public.admin_clear_all_questions() TO service_role;
