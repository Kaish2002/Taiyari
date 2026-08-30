-- ==============================================================================
-- 20260831_onboarding_and_mock_security.sql
-- 1. Upgrade save_user_onboarding_profile RPC for atomic DOB & Target Exam updates.
-- 2. Upgrade start_test_attempt RPC to strictly enforce onboarding completion.
-- ==============================================================================

-- 1. SAVE USER ONBOARDING PROFILE RPC
CREATE OR REPLACE FUNCTION public.save_user_onboarding_profile(
  p_date_of_birth date,
  p_gender text DEFAULT NULL,
  p_exam_ids text[] DEFAULT '{}'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_eid text;
  v_valid_exam_ids text[] := '{}';
BEGIN
  -- Require authentication
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Validate Date of Birth (Required, not null, not in future, realistic age between 10 and 90 years)
  IF p_date_of_birth IS NULL THEN
    RAISE EXCEPTION 'Date of birth is required';
  END IF;

  IF p_date_of_birth > CURRENT_DATE THEN
    RAISE EXCEPTION 'Date of birth cannot be in the future';
  END IF;

  IF p_date_of_birth < (CURRENT_DATE - INTERVAL '90 years') OR p_date_of_birth > (CURRENT_DATE - INTERVAL '10 years') THEN
    RAISE EXCEPTION 'Please enter a valid date of birth (age must be between 10 and 90 years)';
  END IF;

  -- Validate Target Exams (Required, at least 1 valid exam selected)
  IF p_exam_ids IS NULL OR cardinality(p_exam_ids) = 0 THEN
    RAISE EXCEPTION 'At least one target exam must be selected';
  END IF;

  -- Filter and verify exam IDs exist in public.exams
  SELECT array_agg(id::text) INTO v_valid_exam_ids
  FROM public.exams
  WHERE id::text = ANY(p_exam_ids) OR slug = ANY(p_exam_ids) OR name = ANY(p_exam_ids);

  IF v_valid_exam_ids IS NULL OR cardinality(v_valid_exam_ids) = 0 THEN
    RAISE EXCEPTION 'Invalid target exam selection';
  END IF;

  -- Validate Gender if provided
  IF p_gender IS NOT NULL AND p_gender NOT IN ('male', 'female', 'other', 'prefer_not_to_say') THEN
    RAISE EXCEPTION 'Invalid gender value';
  END IF;

  -- Update profiles atomically
  UPDATE public.profiles
  SET 
    date_of_birth = p_date_of_birth,
    gender = p_gender,
    target_exams = v_valid_exam_ids,
    onboarding_completed = TRUE,
    updated_at = NOW()
  WHERE id = v_user_id;

  -- Sync user_exam_preferences table
  DELETE FROM public.user_exam_preferences WHERE user_id = v_user_id;

  FOREACH v_eid IN ARRAY v_valid_exam_ids
  LOOP
    BEGIN
      INSERT INTO public.user_exam_preferences (user_id, exam_id)
      VALUES (v_user_id, v_eid::uuid)
      ON CONFLICT DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_user_id,
    'date_of_birth', p_date_of_birth,
    'target_exams', v_valid_exam_ids,
    'onboarding_completed', true
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_user_onboarding_profile(date, text, text[]) TO authenticated;

-- 2. UPGRADE START TEST ATTEMPT RPC TO ENFORCE ONBOARDING GUARD AT DATABASE LEVEL
CREATE OR REPLACE FUNCTION public.start_test_attempt(
  p_test_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_onboarded boolean := false;
  v_test record;
  v_existing_attempt record;
  v_attempt_id uuid;
  v_deadline timestamptz;
  v_total_questions bigint;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to start a test attempt';
  END IF;

  -- SERVER-SIDE ONBOARDING GUARD
  SELECT COALESCE(onboarding_completed, false) INTO v_onboarded
  FROM public.profiles
  WHERE id = v_user_id;

  IF NOT v_onboarded THEN
    RAISE EXCEPTION 'Onboarding incomplete. Please complete onboarding before attempting mock tests.';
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

  -- Load test details
  SELECT id, title, duration_minutes, total_marks
  INTO v_test
  FROM public.mock_tests
  WHERE id = p_test_id AND status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Mock test not found or not published';
  END IF;

  -- Count questions dynamically
  SELECT COUNT(*) INTO v_total_questions
  FROM public.mock_test_questions
  WHERE test_id = p_test_id;

  v_deadline := clock_timestamp() + (v_test.duration_minutes || ' minutes')::interval;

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
$$;

GRANT EXECUTE ON FUNCTION public.start_test_attempt(uuid) TO authenticated;
