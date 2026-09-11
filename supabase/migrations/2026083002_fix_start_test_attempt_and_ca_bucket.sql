-- ============================================================================
-- Migration: Fix start_test_attempt RPC + CA bucket storage policies
-- Date: 2026-08-30
-- Issues fixed:
--   1. start_test_attempt referenced mock_tests.total_questions which does not exist.
--      Fixed by computing count dynamically from mock_test_questions.
--   2. CA storage bucket had no RLS SELECT policy, blocking authenticated PDF access.
--      Fixed by adding read policy for authenticated users and CRUD policies for admins.
-- ============================================================================

-- ============================================================================
-- 1. FIX: start_test_attempt RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.start_test_attempt(p_test_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_test record;
  v_existing_attempt record;
  v_attempt_id uuid;
  v_deadline timestamptz;
  v_total_questions bigint;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to start a test attempt';
  END IF;

  SELECT id, deadline_at INTO v_existing_attempt
  FROM public.test_attempts
  WHERE user_id = v_user_id 
    AND test_id = p_test_id 
    AND status = 'in_progress'
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    SELECT COUNT(*) INTO v_total_questions
    FROM public.mock_test_questions
    WHERE test_id = p_test_id;

    RETURN jsonb_build_object(
      'attempt_id', v_existing_attempt.id,
      'deadline_at', v_existing_attempt.deadline_at,
      'total_questions', v_total_questions,
      'is_resumed', true
    );
  END IF;

  SELECT id, title, duration_minutes, total_marks
  INTO v_test
  FROM public.mock_tests
  WHERE id = p_test_id AND status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Mock test not found or not published';
  END IF;

  SELECT COUNT(*) INTO v_total_questions
  FROM public.mock_test_questions
  WHERE test_id = p_test_id;

  v_deadline := clock_timestamp() + (v_test.duration_minutes || ' minutes')::interval;

  INSERT INTO public.test_attempts (
    user_id, test_id, score, accuracy, time_taken_seconds,
    status, deadline_at, server_scored, section_scores, summary
  ) VALUES (
    v_user_id, p_test_id, 0, 0, 0,
    'in_progress', v_deadline, true, '{}'::jsonb, '{}'::jsonb
  ) RETURNING id INTO v_attempt_id;

  RETURN jsonb_build_object(
    'attempt_id', v_attempt_id,
    'deadline_at', v_deadline,
    'duration_minutes', v_test.duration_minutes,
    'total_questions', v_total_questions,
    'is_resumed', false
  );
END;
$function$;

-- ============================================================================
-- 2. FIX: CA bucket storage RLS policies
-- ============================================================================

CREATE POLICY "CA bucket read authenticated"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'CA');

CREATE POLICY "CA bucket admin insert"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK ((bucket_id = 'CA') AND is_admin(auth.uid()));

CREATE POLICY "CA bucket admin update"
ON storage.objects FOR UPDATE TO authenticated
USING ((bucket_id = 'CA') AND is_admin(auth.uid()))
WITH CHECK ((bucket_id = 'CA') AND is_admin(auth.uid()));

CREATE POLICY "CA bucket admin delete"
ON storage.objects FOR DELETE TO authenticated
USING ((bucket_id = 'CA') AND is_admin(auth.uid()));
