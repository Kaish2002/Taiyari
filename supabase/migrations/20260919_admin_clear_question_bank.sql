-- 20260919_admin_clear_question_bank.sql
-- Transactional procedure to safely and atomically clear all question content across all exams and sections
-- while preserving all exams, exam sections, exam stages, taxonomy, mock test definitions, practice sets,
-- PYQ papers, study materials, current affairs, user accounts, and site configuration.

CREATE OR REPLACE FUNCTION public.admin_clear_all_questions()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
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
  -- 1. Count records before deletion
  SELECT COUNT(*) INTO v_questions_count FROM public.questions;
  SELECT COUNT(*) INTO v_options_count FROM public.question_options;
  SELECT COUNT(*) INTO v_mock_links_count FROM public.mock_test_questions;
  SELECT COUNT(*) INTO v_practice_links_count FROM public.practice_set_questions;
  SELECT COUNT(*) INTO v_ca_links_count FROM public.current_affairs_quiz_questions;
  SELECT COUNT(*) INTO v_reports_count FROM public.question_reports;
  SELECT COUNT(*) INTO v_test_answers_count FROM public.test_answers;
  SELECT COUNT(*) INTO v_attempts_count FROM public.question_attempts;
  SELECT COUNT(*) INTO v_revisions_count FROM public.user_question_revision;
  SELECT COUNT(*) INTO v_bookmarks_count FROM public.bookmarks WHERE content_type = 'question';

  -- 2. Delete question bookmarks (polymorphic relation)
  DELETE FROM public.bookmarks WHERE content_type = 'question';

  -- 3. Delete from questions table (cascades question_options, mock_test_questions, practice_set_questions, etc.)
  DELETE FROM public.questions;

  -- 4. Clean up any orphaned child records if foreign key didn't cascade for any reason
  DELETE FROM public.question_options;
  DELETE FROM public.mock_test_questions;
  DELETE FROM public.practice_set_questions;
  DELETE FROM public.current_affairs_quiz_questions;
  DELETE FROM public.question_reports;
  DELETE FROM public.test_answers;
  DELETE FROM public.question_attempts;
  DELETE FROM public.user_question_revision;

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

-- Grant execution to authenticated & service_role
GRANT EXECUTE ON FUNCTION public.admin_clear_all_questions() TO authenticated, service_role;
