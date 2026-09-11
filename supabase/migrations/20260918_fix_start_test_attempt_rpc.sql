-- Migration: Fix start_test_attempt RPC to remove obsolete mock_tests.total_questions column reference
-- Description:
--   The public.start_test_attempt(p_test_id uuid) function previously failed with:
--   column "total_questions" does not exist
--   because public.mock_tests does not define a total_questions column.
--   Canonical total questions for a mock test is derived dynamically from
--   public.mock_test_questions WHERE test_id = p_test_id.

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
  v_total_questions bigint := 0;
  v_now timestamptz := clock_timestamp();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to start a test attempt';
  END IF;

  -- Check if active in_progress attempt already exists for this test
  SELECT id, deadline_at INTO v_existing_attempt
  FROM public.test_attempts
  WHERE user_id = v_user_id 
    AND test_id = p_test_id 
    AND status = 'in_progress'
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    -- If the existing in_progress attempt is already past deadline + 60s, close it as timed_out
    IF v_existing_attempt.deadline_at IS NOT NULL 
       AND v_now > (v_existing_attempt.deadline_at + interval '60 seconds') THEN
      UPDATE public.test_attempts SET
        status = 'timed_out',
        submitted_at = v_existing_attempt.deadline_at
      WHERE id = v_existing_attempt.id;

      -- Refresh user performance summary aggregate
      PERFORM public.internal_refresh_user_summary(v_user_id);
    ELSE
      -- Dynamically compute total questions for resumed attempt
      SELECT COUNT(*) INTO v_total_questions
      FROM public.mock_test_questions
      WHERE test_id = p_test_id;

      -- Return active unexpired attempt for resumption
      RETURN jsonb_build_object(
        'attempt_id', v_existing_attempt.id,
        'deadline_at', v_existing_attempt.deadline_at,
        'total_questions', v_total_questions,
        'is_resumed', true
      );
    END IF;
  END IF;

  -- Load test details from canonical mock_tests table (omitting obsolete total_questions column)
  SELECT id, title, duration_minutes, total_marks
  INTO v_test
  FROM public.mock_tests
  WHERE id = p_test_id AND status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Mock test not found or not published';
  END IF;

  -- Dynamically compute total questions from canonical mock_test_questions relation
  SELECT COUNT(*) INTO v_total_questions
  FROM public.mock_test_questions
  WHERE test_id = p_test_id;

  v_deadline := v_now + (v_test.duration_minutes || ' minutes')::interval;

  INSERT INTO public.test_attempts (
    user_id,
    test_id,
    score,
    accuracy,
    time_taken_seconds,
    status,
    deadline_at,
    server_scored,
    section_scores,
    summary
  ) VALUES (
    v_user_id,
    p_test_id,
    0,
    0,
    0,
    'in_progress',
    v_deadline,
    true,
    '{}'::jsonb,
    '{}'::jsonb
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

-- Preserve explicit permissions
REVOKE ALL ON FUNCTION public.start_test_attempt(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_test_attempt(uuid) TO authenticated;
