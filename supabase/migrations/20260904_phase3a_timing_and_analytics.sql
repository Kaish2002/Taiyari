-- ==============================================================================
-- 20260904_phase3a_timing_and_analytics.sql
-- Phase 3A: Learning Analytics Foundation & Server-Enforced Test Timing
-- ==============================================================================

-- 1. UNIQUE INDEX ON question_attempts
-- Prevents duplicate question attempts per test attempt while allowing practice questions (where attempt_id IS NULL)
CREATE UNIQUE INDEX IF NOT EXISTS idx_question_attempts_attempt_q 
ON public.question_attempts(attempt_id, question_id) 
WHERE attempt_id IS NOT NULL;


-- 2. HARDEN RLS ON test_attempts AND test_answers
-- Students can SELECT their own records, but cannot directly INSERT or UPDATE scores, deadlines, or evaluations
DROP POLICY IF EXISTS "attempts_insert_own" ON public.test_attempts;
DROP POLICY IF EXISTS "attempts_update_own" ON public.test_attempts;
DROP POLICY IF EXISTS "answers_insert_own" ON public.test_answers;
DROP POLICY IF EXISTS "answers_update_own" ON public.test_answers;
DROP POLICY IF EXISTS "answers_delete_own" ON public.test_answers;

-- Ensure SELECT policies exist for students & admins
DROP POLICY IF EXISTS "attempts_select_own" ON public.test_attempts;
CREATE POLICY "attempts_select_own" ON public.test_attempts
FOR SELECT TO authenticated
USING ((auth.uid() = user_id) OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "answers_select_own" ON public.test_answers;
CREATE POLICY "answers_select_own" ON public.test_answers
FOR SELECT TO authenticated
USING (
  (EXISTS (
    SELECT 1 FROM public.test_attempts a
    WHERE a.id = test_answers.attempt_id AND a.user_id = auth.uid()
  )) 
  OR public.is_admin(auth.uid())
);


-- 3. SECURE OPTIONAL IN-FLIGHT ANSWER SAVING RPC
-- Allows authenticated students to sync an answer during an in-progress test before final submit,
-- without granting direct table UPDATE privileges and without exposing or setting is_correct.
CREATE OR REPLACE FUNCTION public.save_test_answer(
  p_attempt_id uuid,
  p_question_id uuid,
  p_selected_option text,
  p_time_spent_seconds int DEFAULT 0,
  p_marked_for_review boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_attempt record;
  v_now timestamptz := clock_timestamp();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, user_id, status, deadline_at
  INTO v_attempt
  FROM public.test_attempts
  WHERE id = p_attempt_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Attempt not found';
  END IF;

  IF v_attempt.user_id <> v_user_id AND NOT public.is_admin(v_user_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  IF v_attempt.status <> 'in_progress' THEN
    RAISE EXCEPTION 'Attempt is not active';
  END IF;

  IF v_attempt.deadline_at IS NOT NULL AND v_now > (v_attempt.deadline_at + interval '60 seconds') THEN
    RAISE EXCEPTION 'Test attempt deadline has expired';
  END IF;

  -- Upsert answer with is_correct strictly NULL (evaluation only happens on final submit)
  INSERT INTO public.test_answers (
    attempt_id,
    question_id,
    selected_option,
    is_correct,
    time_spent_seconds,
    marked_for_review
  ) VALUES (
    p_attempt_id,
    p_question_id,
    p_selected_option,
    NULL,
    COALESCE(p_time_spent_seconds, 0),
    COALESCE(p_marked_for_review, false)
  )
  ON CONFLICT (attempt_id, question_id) DO UPDATE SET
    selected_option = EXCLUDED.selected_option,
    time_spent_seconds = EXCLUDED.time_spent_seconds,
    marked_for_review = EXCLUDED.marked_for_review;

  RETURN jsonb_build_object('success', true, 'attempt_id', p_attempt_id, 'question_id', p_question_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_test_answer(uuid, uuid, text, int, boolean) TO authenticated;


-- 4. START TEST ATTEMPT RPC (Auto-expires stale in_progress attempts)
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
      -- Return active unexpired attempt for resumption
      RETURN jsonb_build_object(
        'attempt_id', v_existing_attempt.id,
        'deadline_at', v_existing_attempt.deadline_at,
        'is_resumed', true
      );
    END IF;
  END IF;

  -- Load test details
  SELECT id, title, duration_minutes, total_questions, total_marks
  INTO v_test
  FROM public.mock_tests
  WHERE id = p_test_id AND status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Mock test not found or not published';
  END IF;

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
    'total_questions', v_test.total_questions,
    'is_resumed', false
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.start_test_attempt(uuid) TO authenticated;


-- 5. REFRESH USER PERFORMANCE SUMMARY (Weighted Accuracy Calculation)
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
  v_attempted_questions int := 0;
  v_correct_count int := 0;
  v_incorrect_count int := 0;
  v_weighted_accuracy numeric := 0;
BEGIN
  -- Test attempts metrics
  SELECT 
    COUNT(*),
    COALESCE(SUM(score), 0),
    COALESCE(ROUND(AVG(score), 2), 0),
    COALESCE(MAX(score), 0)
  INTO 
    v_total_tests,
    v_total_score,
    v_avg_score,
    v_best_score
  FROM public.test_attempts
  WHERE user_id = p_user_id AND status IN ('submitted', 'timed_out');

  -- Aggregate answers across completed user attempts
  SELECT 
    COUNT(*) FILTER (WHERE ans.selected_option IS NOT NULL),
    COUNT(*) FILTER (WHERE ans.is_correct = true),
    COUNT(*) FILTER (WHERE ans.is_correct = false AND ans.selected_option IS NOT NULL)
  INTO 
    v_attempted_questions,
    v_correct_count,
    v_incorrect_count
  FROM public.test_answers ans
  JOIN public.test_attempts att ON att.id = ans.attempt_id
  WHERE att.user_id = p_user_id AND att.status IN ('submitted', 'timed_out');

  -- Weighted overall accuracy: (total_correct / total_attempted) * 100
  IF v_attempted_questions > 0 THEN
    v_weighted_accuracy := ROUND((v_correct_count::numeric / v_attempted_questions::numeric) * 100, 2);
  ELSE
    v_weighted_accuracy := 0.00;
  END IF;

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
    v_attempted_questions,
    v_correct_count,
    v_incorrect_count,
    v_weighted_accuracy,
    v_avg_score,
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


-- 6. SUBMIT TEST ATTEMPT RPC (Atomic Row Lock, Idempotent, Server Grading)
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
  v_sec_name text;
  v_sec_obj jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- ROW-LEVEL LOCK: Acquire row lock on test_attempts to prevent concurrent race conditions
  SELECT * INTO v_attempt
  FROM public.test_attempts
  WHERE id = p_attempt_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Test attempt not found';
  END IF;

  IF v_attempt.user_id <> v_user_id AND NOT public.is_admin(v_user_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  -- IDEMPOTENCY: If already submitted or timed out, return stored results immediately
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

  -- Pre-populate section map
  FOR v_q_item IN (
    SELECT DISTINCT COALESCE(mtq.section_name, 'General') AS sec_name
    FROM public.mock_test_questions mtq
    WHERE mtq.test_id = v_attempt.test_id
  ) LOOP
    v_section_scores := jsonb_set(
      v_section_scores, 
      ARRAY[v_q_item.sec_name], 
      jsonb_build_object(
        'totalQuestions', 0,
        'attempted', 0,
        'correct', 0,
        'incorrect', 0,
        'score', 0,
        'maxMarks', 0,
        'accuracy', 0,
        'timeSpentSeconds', 0
      )
    );
  END LOOP;

  -- Grade each test question from official database records
  FOR v_q_item IN (
    SELECT 
      q.id AS question_id,
      q.correct_option,
      q.subject_id,
      q.topic_id,
      q.exam_id,
      COALESCE(mtq.marks, q.marks, 1.0) AS marks,
      COALESCE(mtq.negative_marks, q.negative_marks, 0.25) AS negative_marks,
      COALESCE(mtq.section_name, 'General') AS section_name
    FROM public.mock_test_questions mtq
    JOIN public.questions q ON q.id = mtq.question_id
    WHERE mtq.test_id = v_attempt.test_id
    ORDER BY mtq.question_order
  ) LOOP
    v_total_q := v_total_q + 1;
    v_sec_name := v_q_item.section_name;
    v_marks := v_q_item.marks;
    v_neg_marks := v_q_item.negative_marks;
    v_max_marks := v_max_marks + v_marks;

    -- Extract client-provided response
    v_selected := p_answers->v_q_item.question_id::text->>'selectedOption';
    v_spent_sec := COALESCE((p_answers->v_q_item.question_id::text->>'timeSpentSeconds')::int, 0);
    v_is_marked := COALESCE((p_answers->v_q_item.question_id::text->>'markedForReview')::boolean, false);

    IF v_is_marked THEN
      v_marked := v_marked + 1;
    END IF;

    -- Update section stats
    v_sec_obj := v_section_scores->v_sec_name;
    v_sec_obj := jsonb_set(v_sec_obj, '{totalQuestions}', to_jsonb((v_sec_obj->>'totalQuestions')::int + 1));
    v_sec_obj := jsonb_set(v_sec_obj, '{maxMarks}', to_jsonb((v_sec_obj->>'maxMarks')::numeric + v_marks));
    v_sec_obj := jsonb_set(v_sec_obj, '{timeSpentSeconds}', to_jsonb((v_sec_obj->>'timeSpentSeconds')::int + v_spent_sec));

    IF v_selected IS NOT NULL AND v_selected <> '' THEN
      v_attempted := v_attempted + 1;
      v_sec_obj := jsonb_set(v_sec_obj, '{attempted}', to_jsonb((v_sec_obj->>'attempted')::int + 1));

      IF v_selected = v_q_item.correct_option THEN
        v_is_correct := true;
        v_correct := v_correct + 1;
        v_total_score := v_total_score + v_marks;
        v_sec_obj := jsonb_set(v_sec_obj, '{correct}', to_jsonb((v_sec_obj->>'correct')::int + 1));
        v_sec_obj := jsonb_set(v_sec_obj, '{score}', to_jsonb((v_sec_obj->>'score')::numeric + v_marks));
      ELSE
        v_is_correct := false;
        v_incorrect := v_incorrect + 1;
        v_total_score := v_total_score - v_neg_marks;
        v_sec_obj := jsonb_set(v_sec_obj, '{incorrect}', to_jsonb((v_sec_obj->>'incorrect')::int + 1));
        v_sec_obj := jsonb_set(v_sec_obj, '{score}', to_jsonb((v_sec_obj->>'score')::numeric - v_neg_marks));
      END IF;

      -- Populate question_attempts with ON CONFLICT DO UPDATE
      INSERT INTO public.question_attempts (
        user_id,
        question_id,
        selected_option,
        is_correct,
        time_spent_seconds,
        source,
        subject_id,
        topic_id,
        exam_id,
        attempt_id
      ) VALUES (
        v_user_id,
        v_q_item.question_id,
        v_selected,
        v_is_correct,
        v_spent_sec,
        'mock_test',
        v_q_item.subject_id,
        v_q_item.topic_id,
        COALESCE(v_q_item.exam_id, v_test.exam_id),
        p_attempt_id
      )
      ON CONFLICT (attempt_id, question_id) WHERE attempt_id IS NOT NULL
      DO UPDATE SET
        selected_option = EXCLUDED.selected_option,
        is_correct = EXCLUDED.is_correct,
        time_spent_seconds = EXCLUDED.time_spent_seconds;
    ELSE
      v_selected := NULL;
      v_is_correct := NULL;
      v_unattempted := v_unattempted + 1;
    END IF;

    -- Update section accuracy
    IF (v_sec_obj->>'attempted')::int > 0 THEN
      v_sec_obj := jsonb_set(
        v_sec_obj, 
        '{accuracy}', 
        to_jsonb(ROUND(((v_sec_obj->>'correct')::numeric / (v_sec_obj->>'attempted')::numeric) * 100, 2))
      );
    END IF;

    v_section_scores := jsonb_set(v_section_scores, ARRAY[v_sec_name], v_sec_obj);

    -- Upsert answer row in test_answers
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

  -- Update test attempt row with authoritative server score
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
    'section_scores', v_section_scores,
    'summary', v_summary,
    'is_repeat', false
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_test_attempt(uuid, jsonb) TO authenticated;
