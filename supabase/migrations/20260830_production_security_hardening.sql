-- ==============================================================================
-- 20260830_production_security_hardening.sql
-- Fix P1 Security Issues:
-- 1. Restrict public.profiles SELECT to self or admin (prevent peer enumeration)
-- 2. get_attempt_questions: strictly omit correct_option & explanation during active exam
-- 3. submit_test_attempt: server-authoritative grading, populate answers & question_attempts
-- ==============================================================================

-- 1. FIX PROFILES RLS: Prevent peer profile harvesting
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;

CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING ((auth.uid() = id) OR public.is_admin(auth.uid()));

-- 2. UPGRADE GET_ATTEMPT_QUESTIONS: Sanitized Active Test Questions (No Answer Keys / Explanations)
CREATE OR REPLACE FUNCTION public.get_attempt_questions(p_attempt_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_attempt record;
  v_test record;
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

  -- Load test metadata
  SELECT id, title, duration_minutes, total_questions, total_marks, default_positive_marks, default_negative_marks, exam_id
  INTO v_test
  FROM public.mock_tests
  WHERE id = v_attempt.test_id;

  -- Build questions payload WITHOUT correct_option or explanation
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', q.id,
      'section_name', COALESCE(mtq.section_name, 'General Intelligence & Reasoning'),
      'question_order', COALESCE(mtq.question_order, 1),
      'test_marks', COALESCE(mtq.marks, q.marks, v_test.default_positive_marks, 2.0),
      'test_negative_marks', COALESCE(mtq.negative_marks, q.negative_marks, v_test.default_negative_marks, 0.5),
      'question_text', q.question_text,
      'question_image', q.question_image,
      'question_type', q.question_type,
      'difficulty', q.difficulty,
      'subject_id', q.subject_id,
      'topic_id', q.topic_id,
      'exam_id', COALESCE(q.exam_id, v_test.exam_id),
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
    'test', jsonb_build_object(
      'id', v_test.id,
      'title', v_test.title,
      'duration_minutes', v_test.duration_minutes,
      'total_questions', v_test.total_questions,
      'total_marks', v_test.total_marks,
      'default_positive_marks', v_test.default_positive_marks,
      'default_negative_marks', v_test.default_negative_marks,
      'exam_id', v_test.exam_id
    ),
    'status', v_attempt.status,
    'deadline_at', v_attempt.deadline_at,
    'questions', COALESCE(v_result, '[]'::jsonb)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_attempt_questions(uuid) TO authenticated;

-- 3. UPGRADE SUBMIT_TEST_ATTEMPT: Server-Authoritative Grading & Answer Verification
CREATE OR REPLACE FUNCTION public.submit_test_attempt(p_attempt_id uuid, p_answers jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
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

  v_sec_name text;
  v_sec_obj jsonb;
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
    RAISE EXCEPTION 'Access denied: attempt belongs to another user';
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

  -- Grade each test question from the official database tables (server-side truth)
  FOR v_q_item IN (
    SELECT 
      q.id AS question_id,
      q.correct_option,
      q.subject_id,
      q.topic_id,
      q.exam_id,
      COALESCE(mtq.marks, q.marks, v_test.default_positive_marks, 2.0) AS marks,
      COALESCE(mtq.negative_marks, q.negative_marks, v_test.default_negative_marks, 0.5) AS negative_marks,
      COALESCE(mtq.section_name, 'General Intelligence & Reasoning') AS section_name
    FROM public.mock_test_questions mtq
    JOIN public.questions q ON q.id = mtq.question_id
    WHERE mtq.test_id = v_attempt.test_id
    ORDER BY mtq.question_order
  ) LOOP
    v_total_q := v_total_q + 1;
    v_marks := v_q_item.marks;
    v_neg_marks := v_q_item.negative_marks;
    v_max_marks := v_max_marks + v_marks;
    v_sec_name := v_q_item.section_name;

    -- Initialize section score in JSON if not present
    IF NOT (v_section_scores ? v_sec_name) THEN
      v_section_scores := jsonb_set(
        v_section_scores, 
        ARRAY[v_sec_name], 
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
    END IF;

    -- Extract candidate's submitted answer
    v_selected := p_answers->v_q_item.question_id::text->>'selectedOption';
    v_spent_sec := COALESCE((p_answers->v_q_item.question_id::text->>'timeSpentSeconds')::int, 0);
    v_is_marked := COALESCE((p_answers->v_q_item.question_id::text->>'markedForReview')::boolean, false);

    IF v_is_marked THEN
      v_marked := v_marked + 1;
    END IF;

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

      -- Populate question_attempts for granular analytics & weak area tracking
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
      );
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
