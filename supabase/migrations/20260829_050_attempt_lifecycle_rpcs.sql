-- ==============================================================================
-- 20260829_050_attempt_lifecycle_rpcs.sql
-- Server-side Attempt Lifecycle, Scoring, Streaks & Performance Summary
-- ==============================================================================

-- 1. SCHEMA ADDITIONS
ALTER TABLE public.test_attempts
  ADD COLUMN IF NOT EXISTS deadline_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS server_scored  BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS longest_streak INT NOT NULL DEFAULT 0;

ALTER TABLE public.test_answers
  DROP CONSTRAINT IF EXISTS uq_test_answers_attempt_question;
ALTER TABLE public.test_answers
  ADD CONSTRAINT uq_test_answers_attempt_question UNIQUE (attempt_id, question_id);


-- 2. PUBLIC QUESTIONS VIEW (Masks correct_option and explanation for in-progress attempts)
CREATE OR REPLACE VIEW public.questions_public AS
SELECT 
    id,
    subject_id,
    topic_id,
    exam_id,
    question_text,
    question_image,
    question_type,
    difficulty,
    marks,
    negative_marks,
    language,
    source,
    year,
    shift,
    is_pyq,
    status,
    created_at,
    updated_at
FROM public.questions;

GRANT SELECT ON public.questions_public TO authenticated, anon;


-- 3. START TEST ATTEMPT RPC
CREATE OR REPLACE FUNCTION public.start_test_attempt(p_test_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_test record;
  v_existing_attempt record;
  v_attempt_id uuid;
  v_deadline timestamptz;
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
    RETURN jsonb_build_object(
      'attempt_id', v_existing_attempt.id,
      'deadline_at', v_existing_attempt.deadline_at,
      'is_resumed', true
    );
  END IF;

  -- Load test details
  SELECT id, title, duration_minutes, total_questions, total_marks
  INTO v_test
  FROM public.mock_tests
  WHERE id = p_test_id AND status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Mock test not found or not published';
  END IF;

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
    'total_questions', v_test.total_questions,
    'is_resumed', false
  );
END;
$$;


-- 4. GET ATTEMPT QUESTIONS RPC (Without answer key / explanations)
CREATE OR REPLACE FUNCTION public.get_attempt_questions(p_attempt_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_attempt record;
  v_result jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT a.id, a.user_id, a.test_id, a.status, a.deadline_at
  INTO v_attempt
  FROM public.test_attempts a
  WHERE a.id = p_attempt_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Attempt not found';
  END IF;

  IF v_attempt.user_id <> v_user_id AND NOT public.is_admin(v_user_id) THEN
    RAISE EXCEPTION 'Access denied to this attempt';
  END IF;

  SELECT jsonb_agg(
    jsonb_build_object(
      'id', q.id,
      'section_name', COALESCE(mtq.section_name, 'General'),
      'question_order', COALESCE(mtq.question_order, 1),
      'marks', COALESCE(mtq.marks, q.marks, 1.0),
      'negative_marks', COALESCE(mtq.negative_marks, q.negative_marks, 0.25),
      'question_text', q.question_text,
      'question_type', q.question_type,
      'difficulty', q.difficulty,
      'subject_id', q.subject_id,
      'topic_id', q.topic_id,
      'options', COALESCE(
        (
          SELECT jsonb_agg(
            jsonb_build_object(
              'id', opt.id,
              'option_key', opt.option_key,
              'option_text', opt.option_text,
              'option_image', opt.option_image
            ) ORDER BY opt.option_key
          )
          FROM public.question_options opt
          WHERE opt.question_id = q.id
        ),
        '[]'::jsonb
      )
    ) ORDER BY COALESCE(mtq.question_order, 1)
  ) INTO v_result
  FROM public.mock_test_questions mtq
  JOIN public.questions q ON q.id = mtq.question_id
  WHERE mtq.test_id = v_attempt.test_id;

  RETURN jsonb_build_object(
    'attempt_id', v_attempt.id,
    'status', v_attempt.status,
    'deadline_at', v_attempt.deadline_at,
    'questions', COALESCE(v_result, '[]'::jsonb)
  );
END;
$$;


-- 5. REFRESH USER PERFORMANCE SUMMARY HELPER FUNCTION
CREATE OR REPLACE FUNCTION public.internal_refresh_user_summary(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_total_tests int := 0;
  v_total_score numeric := 0;
  v_avg_score numeric := 0;
  v_best_score numeric := 0;
  v_total_questions int := 0;
  v_correct_count int := 0;
  v_incorrect_count int := 0;
  v_unattempted_count int := 0;
  v_avg_accuracy numeric := 0;
  v_total_time int := 0;
BEGIN
  SELECT 
    COUNT(*),
    COALESCE(SUM(score), 0),
    COALESCE(AVG(score), 0),
    COALESCE(MAX(score), 0),
    COALESCE(AVG(accuracy), 0),
    COALESCE(SUM(time_taken_seconds), 0)
  INTO 
    v_total_tests,
    v_total_score,
    v_avg_score,
    v_best_score,
    v_avg_accuracy,
    v_total_time
  FROM public.test_attempts
  WHERE user_id = p_user_id AND status IN ('submitted', 'timed_out');

  -- Aggregate answers across user attempts
  SELECT 
    COUNT(*),
    COUNT(*) FILTER (WHERE ans.is_correct = true),
    COUNT(*) FILTER (WHERE ans.is_correct = false AND ans.selected_option IS NOT NULL),
    COUNT(*) FILTER (WHERE ans.selected_option IS NULL)
  INTO 
    v_total_questions,
    v_correct_count,
    v_incorrect_count,
    v_unattempted_count
  FROM public.test_answers ans
  JOIN public.test_attempts att ON att.id = ans.attempt_id
  WHERE att.user_id = p_user_id AND att.status IN ('submitted', 'timed_out');

  INSERT INTO public.user_performance_summary (
    user_id,
    total_tests_completed,
    total_questions_attempted,
    total_correct,
    total_incorrect,
    overall_accuracy,
    average_score,
    highest_score,
    last_updated
  ) VALUES (
    p_user_id,
    v_total_tests,
    v_total_questions,
    v_correct_count,
    v_incorrect_count,
    ROUND(v_avg_accuracy, 2),
    ROUND(v_avg_score, 2),
    ROUND(v_best_score, 2),
    NOW()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    total_tests_completed = EXCLUDED.total_tests_completed,
    total_questions_attempted = EXCLUDED.total_questions_attempted,
    total_correct = EXCLUDED.total_correct,
    total_incorrect = EXCLUDED.total_incorrect,
    overall_accuracy = EXCLUDED.overall_accuracy,
    average_score = EXCLUDED.average_score,
    highest_score = EXCLUDED.highest_score,
    last_updated = NOW();
END;
$$;


-- 6. SUBMIT TEST ATTEMPT RPC (Idempotent, Server-side Grading)
CREATE OR REPLACE FUNCTION public.submit_test_attempt(
  p_attempt_id uuid,
  p_answers jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_attempt record;
  v_test record;
  v_now timestamptz := clock_timestamp();
  v_status text := 'submitted';
  v_time_taken int := 0;

  v_total_q int := 0;
  v_attempted int := 0;
  v_correct int := 0;
  v_incorrect int := 0;
  v_unattempted int := 0;
  v_marked int := 0;

  v_total_score numeric := 0;
  v_max_marks numeric := 0;
  v_accuracy numeric := 0;

  v_q_item record;
  v_selected text;
  v_is_correct boolean;
  v_spent_sec int;
  v_is_marked boolean;
  v_marks numeric;
  v_neg_marks numeric;

  v_section_scores jsonb := '{}'::jsonb;
  v_summary jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_attempt
  FROM public.test_attempts
  WHERE id = p_attempt_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Test attempt not found';
  END IF;

  IF v_attempt.user_id <> v_user_id AND NOT public.is_admin(v_user_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  -- IDEMPOTENCY: If already submitted or timed out, return stored results directly
  IF v_attempt.status IN ('submitted', 'timed_out') THEN
    RETURN jsonb_build_object(
      'attempt_id', v_attempt.id,
      'score', v_attempt.score,
      'accuracy', v_attempt.accuracy,
      'time_taken_seconds', v_attempt.time_taken_seconds,
      'status', v_attempt.status,
      'submitted_at', v_attempt.submitted_at,
      'section_scores', v_attempt.section_scores,
      'summary', v_attempt.summary,
      'is_repeat', true
    );
  END IF;

  -- Check deadline (with 60s network grace)
  IF v_attempt.deadline_at IS NOT NULL AND v_now > (v_attempt.deadline_at + interval '60 seconds') THEN
    v_status := 'timed_out';
  END IF;

  SELECT * INTO v_test FROM public.mock_tests WHERE id = v_attempt.test_id;
  v_time_taken := GREATEST(1, EXTRACT(EPOCH FROM (v_now - v_attempt.created_at))::int);
  IF v_test.duration_minutes IS NOT NULL THEN
    v_time_taken := LEAST(v_time_taken, v_test.duration_minutes * 60);
  END IF;

  -- Grade each test question from the official database tables
  FOR v_q_item IN (
    SELECT 
      q.id AS question_id,
      q.correct_option,
      COALESCE(mtq.marks, q.marks, 1.0) AS marks,
      COALESCE(mtq.negative_marks, q.negative_marks, 0.25) AS negative_marks,
      COALESCE(mtq.section_name, 'General') AS section_name
    FROM public.mock_test_questions mtq
    JOIN public.questions q ON q.id = mtq.question_id
    WHERE mtq.test_id = v_attempt.test_id
    ORDER BY mtq.question_order
  ) LOOP
    v_total_q := v_total_q + 1;
    v_marks := v_q_item.marks;
    v_neg_marks := v_q_item.negative_marks;
    v_max_marks := v_max_marks + v_marks;

    -- Extract client-provided response for this question from p_answers map
    v_selected := p_answers->v_q_item.question_id::text->>'selectedOption';
    v_spent_sec := COALESCE((p_answers->v_q_item.question_id::text->>'timeSpentSeconds')::int, 0);
    v_is_marked := COALESCE((p_answers->v_q_item.question_id::text->>'markedForReview')::boolean, false);

    IF v_is_marked THEN
      v_marked := v_marked + 1;
    END IF;

    IF v_selected IS NOT NULL AND v_selected <> '' THEN
      v_attempted := v_attempted + 1;
      IF v_selected = v_q_item.correct_option THEN
        v_is_correct := true;
        v_correct := v_correct + 1;
        v_total_score := v_total_score + v_marks;
      ELSE
        v_is_correct := false;
        v_incorrect := v_incorrect + 1;
        v_total_score := v_total_score - v_neg_marks;
      END IF;
    ELSE
      v_selected := NULL;
      v_is_correct := NULL;
      v_unattempted := v_unattempted + 1;
    END IF;

    -- Upsert answer row
    INSERT INTO public.test_answers (
      attempt_id,
      question_id,
      selected_option,
      is_correct,
      time_spent_seconds,
      marked_for_review
    ) VALUES (
      p_attempt_id,
      v_q_item.question_id,
      v_selected,
      v_is_correct,
      v_spent_sec,
      v_is_marked
    )
    ON CONFLICT (attempt_id, question_id) DO UPDATE SET
      selected_option = EXCLUDED.selected_option,
      is_correct = EXCLUDED.is_correct,
      time_spent_seconds = EXCLUDED.time_spent_seconds,
      marked_for_review = EXCLUDED.marked_for_review;
  END LOOP;

  IF v_attempted > 0 THEN
    v_accuracy := ROUND((v_correct::numeric / v_attempted::numeric) * 100, 2);
  ELSE
    v_accuracy := 0;
  END IF;

  v_summary := jsonb_build_object(
    'totalQuestions', v_total_q,
    'attempted', v_attempted,
    'correct', v_correct,
    'incorrect', v_incorrect,
    'unattempted', v_unattempted,
    'markedForReview', v_marked,
    'maxMarks', v_max_marks,
    'serverGraded', true
  );

  -- Update test attempt row
  UPDATE public.test_attempts SET
    score = ROUND(v_total_score, 2),
    accuracy = v_accuracy,
    time_taken_seconds = v_time_taken,
    status = v_status,
    submitted_at = v_now,
    server_scored = true,
    section_scores = v_section_scores,
    summary = v_summary
  WHERE id = p_attempt_id;

  -- Refresh user performance summary aggregate
  PERFORM public.internal_refresh_user_summary(v_user_id);

  RETURN jsonb_build_object(
    'attempt_id', p_attempt_id,
    'score', ROUND(v_total_score, 2),
    'accuracy', v_accuracy,
    'time_taken_seconds', v_time_taken,
    'status', v_status,
    'submitted_at', v_now,
    'summary', v_summary,
    'is_repeat', false
  );
END;
$$;


-- 7. TOUCH STREAK RPC (Handles IST Date Boundaries Asia/Kolkata)
CREATE OR REPLACE FUNCTION public.touch_streak()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_today_ist date := (NOW() AT TIME ZONE 'Asia/Kolkata')::date;
  v_profile record;
  v_new_streak int;
  v_new_longest int;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT streak_count, longest_streak, last_active_date
  INTO v_profile
  FROM public.profiles
  WHERE id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  IF v_profile.last_active_date = v_today_ist THEN
    -- Already active today, return existing streak (minimum 1)
    v_new_streak := GREATEST(COALESCE(v_profile.streak_count, 1), 1);
    v_new_longest := GREATEST(COALESCE(v_profile.longest_streak, 1), v_new_streak);
    RETURN jsonb_build_object(
      'streak_count', v_new_streak,
      'longest_streak', v_new_longest,
      'last_active_date', v_today_ist
    );
  ELSIF v_profile.last_active_date = (v_today_ist - 1) THEN
    -- Active yesterday: increment streak
    v_new_streak := GREATEST(COALESCE(v_profile.streak_count, 0), 0) + 1;
  ELSE
    -- Missed more than 1 day or first active: set streak to 1
    v_new_streak := 1;
  END IF;

  v_new_longest := GREATEST(COALESCE(v_profile.longest_streak, 0), v_new_streak);

  UPDATE public.profiles SET
    streak_count = v_new_streak,
    longest_streak = v_new_longest,
    last_active_date = v_today_ist,
    updated_at = NOW()
  WHERE id = v_user_id;

  RETURN jsonb_build_object(
    'streak_count', v_new_streak,
    'longest_streak', v_new_longest,
    'last_active_date', v_today_ist
  );
END;
$$;


-- 8. REAL ATTEMPT PERCENTILE RPC (Cohort Calculation)
CREATE OR REPLACE FUNCTION public.get_attempt_percentile(p_attempt_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_attempt record;
  v_cohort_size int;
  v_rank int;
  v_below_count int;
  v_percentile numeric;
BEGIN
  SELECT id, test_id, score, status INTO v_attempt
  FROM public.test_attempts
  WHERE id = p_attempt_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Attempt not found';
  END IF;

  -- Count completed attempts for this test
  SELECT COUNT(*) INTO v_cohort_size
  FROM public.test_attempts
  WHERE test_id = v_attempt.test_id 
    AND status IN ('submitted', 'timed_out');

  -- If fewer than 20 attempts, return honest "not enough data"
  IF v_cohort_size < 20 THEN
    RETURN jsonb_build_object(
      'cohort_size', v_cohort_size,
      'percentile', null,
      'rank', null,
      'message', 'Requires a minimum cohort of 20 students for statistical percentile'
    );
  END IF;

  -- Calculate rank (1-indexed, dense or standard)
  SELECT COUNT(*) + 1 INTO v_rank
  FROM public.test_attempts
  WHERE test_id = v_attempt.test_id 
    AND status IN ('submitted', 'timed_out')
    AND score > v_attempt.score;

  -- Calculate count of attempts with lower score
  SELECT COUNT(*) INTO v_below_count
  FROM public.test_attempts
  WHERE test_id = v_attempt.test_id 
    AND status IN ('submitted', 'timed_out')
    AND score < v_attempt.score;

  v_percentile := ROUND(((v_below_count::numeric + 0.5) / v_cohort_size::numeric) * 100, 1);

  RETURN jsonb_build_object(
    'cohort_size', v_cohort_size,
    'rank', v_rank,
    'percentile', v_percentile
  );
END;
$$;

-- Narrow function permissions
REVOKE ALL ON FUNCTION public.start_test_attempt(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_test_attempt(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.get_attempt_questions(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_attempt_questions(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.submit_test_attempt(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_test_attempt(uuid, jsonb) TO authenticated;

REVOKE ALL ON FUNCTION public.touch_streak() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.touch_streak() TO authenticated;

REVOKE ALL ON FUNCTION public.get_attempt_percentile(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_attempt_percentile(uuid) TO authenticated;
