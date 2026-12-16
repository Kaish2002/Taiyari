-- =============================================================================
-- Clear question bank WITHOUT destroying student history
-- =============================================================================
-- Previously admin_clear_all_questions() hard-deleted every question, which
-- (via ON DELETE CASCADE and explicit deletes) also wiped every student's
-- test_answers, question_attempts, revision queue and question bookmarks.
--
-- New behaviour:
--   * Questions that any student has interacted with (test answer, attempt,
--     revision entry or bookmark) are ARCHIVED (status = 'archived'). Students
--     only ever see status = 'published', so they disappear from the bank,
--     practice and feeds, but past results, attempts and bookmarks survive.
--   * Questions with no student history are hard-deleted as before (their
--     options, links and reports cascade).
--   * The admin code sequence is only reset when no archived question still
--     holds a code, so re-imports never collide with idx_questions_admin_code.
--
-- The jsonb contract keeps every previous key and adds archived_questions.
-- Safe to re-run.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.admin_clear_all_questions()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller_role TEXT := current_setting('request.jwt.claim.role', true);
  v_actor_id UUID := public.current_user_profile_id();
  v_questions_count INT := 0;
  v_archived_count INT := 0;
  v_options_count INT := 0;
  v_mock_links_count INT := 0;
  v_practice_links_count INT := 0;
  v_ca_links_count INT := 0;
  v_reports_count INT := 0;
BEGIN
  IF v_caller_role = 'authenticated' THEN
    IF v_actor_id IS NULL OR NOT public.is_super_admin(v_actor_id) THEN
      RAISE EXCEPTION 'Unauthorized: Super admin privileges required to clear question bank.';
    END IF;
  END IF;

  -- 1. Identify questions that carry student history.
  DROP TABLE IF EXISTS _keep_questions;
  CREATE TEMP TABLE _keep_questions ON COMMIT DROP AS
    SELECT DISTINCT question_id AS id FROM (
      SELECT question_id FROM public.test_answers WHERE question_id IS NOT NULL
      UNION SELECT question_id FROM public.question_attempts WHERE question_id IS NOT NULL
      UNION SELECT question_id FROM public.user_question_revision WHERE question_id IS NOT NULL
      UNION SELECT content_id FROM public.bookmarks WHERE content_type = 'question' AND content_id IS NOT NULL
    ) h;

  -- 2. Count what will be hard-deleted (questions without history).
  SELECT COUNT(*) INTO v_questions_count FROM public.questions q
    WHERE NOT EXISTS (SELECT 1 FROM _keep_questions k WHERE k.id = q.id);
  SELECT COUNT(*) INTO v_options_count FROM public.question_options o
    WHERE NOT EXISTS (SELECT 1 FROM _keep_questions k WHERE k.id = o.question_id);
  SELECT COUNT(*) INTO v_mock_links_count FROM public.mock_test_questions m
    WHERE NOT EXISTS (SELECT 1 FROM _keep_questions k WHERE k.id = m.question_id);
  SELECT COUNT(*) INTO v_practice_links_count FROM public.practice_set_questions p
    WHERE NOT EXISTS (SELECT 1 FROM _keep_questions k WHERE k.id = p.question_id);
  SELECT COUNT(*) INTO v_ca_links_count FROM public.current_affairs_quiz_questions c
    WHERE NOT EXISTS (SELECT 1 FROM _keep_questions k WHERE k.id = c.question_id);
  SELECT COUNT(*) INTO v_reports_count FROM public.question_reports r
    WHERE NOT EXISTS (SELECT 1 FROM _keep_questions k WHERE k.id = r.question_id);

  -- 3. Archive questions with student history (kept for past results).
  UPDATE public.questions q SET status = 'archived', updated_at = NOW()
    WHERE EXISTS (SELECT 1 FROM _keep_questions k WHERE k.id = q.id)
      AND q.status <> 'archived';
  SELECT COUNT(*) INTO v_archived_count FROM public.questions q
    WHERE EXISTS (SELECT 1 FROM _keep_questions k WHERE k.id = q.id);

  -- 4. Hard-delete the rest (children cascade).
  DELETE FROM public.questions q
    WHERE NOT EXISTS (SELECT 1 FROM _keep_questions k WHERE k.id = q.id);

  -- 5. Reset the admin code sequence only when nothing still holds a code.
  IF v_archived_count = 0
     AND EXISTS (SELECT 1 FROM pg_sequences WHERE schemaname = 'public' AND sequencename = 'question_admin_code_seq') THEN
    PERFORM setval('public.question_admin_code_seq', 1, false);
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'deleted_questions', v_questions_count,
    'archived_questions', v_archived_count,
    'deleted_options', v_options_count,
    'deleted_mock_links', v_mock_links_count,
    'deleted_practice_links', v_practice_links_count,
    'deleted_ca_links', v_ca_links_count,
    'deleted_reports', v_reports_count,
    'deleted_test_answers', 0,
    'deleted_attempts', 0,
    'deleted_revisions', 0,
    'deleted_bookmarks', 0,
    'cleared_at', clock_timestamp()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_clear_all_questions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_clear_all_questions() TO service_role;
