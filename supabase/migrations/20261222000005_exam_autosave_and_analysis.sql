-- =============================================================================
-- Tests: answers saved while they are given, richer results, no self-made scores
-- =============================================================================
-- RUN THIS BEFORE the matching app version is deployed, after 20261222000004. The site
-- before it keeps working.
--
--   * save_test_progress() keeps a copy of the answers during a test, so a student can go
--     on with another device, and a phone that dies does not cost the whole test.
--   * start_test_attempt() returns that copy. When the time ran out while the student was
--     away, it grades the copy and points to that result; before, such a test scored 0.
--   * get_attempt_result_insights() also returns pictures, and names topics from the
--     exam's own topic list, so a result can link to practice of exactly that topic.
--   * Students could write to their own unfinished attempts and answers directly, the
--     score included. All writing goes through the graded functions, so that is closed.
-- Safe to re-run.
-- =============================================================================

-- 1. ONLY THE GRADING FUNCTIONS WRITE RESULTS -----------------------------------------
DROP POLICY IF EXISTS "attempts_insert_own" ON public.test_attempts;
DROP POLICY IF EXISTS "attempts_update_own_in_progress" ON public.test_attempts;
DROP POLICY IF EXISTS "answers_write_own_in_progress" ON public.test_answers;
DROP POLICY IF EXISTS "answers_update_own_in_progress" ON public.test_answers;
DROP POLICY IF EXISTS "Users can insert own question_attempts" ON public.question_attempts;
DROP POLICY IF EXISTS "Users can update own question_attempts" ON public.question_attempts;

-- 2. SAVING DURING A TEST ----------------------------------------------------------------
ALTER TABLE public.test_attempts
  ADD COLUMN IF NOT EXISTS saved_answers JSONB,
  ADD COLUMN IF NOT EXISTS saved_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.save_test_progress(p_attempt_id UUID, p_answers JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := public.current_user_profile_id();
  v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF jsonb_typeof(p_answers) IS DISTINCT FROM 'object' OR pg_column_size(p_answers) > 500000 THEN
    RAISE EXCEPTION 'Invalid answers';
  END IF;
  UPDATE public.test_attempts SET saved_answers = p_answers, saved_at = v_now
  WHERE id = p_attempt_id AND user_id = v_user_id AND status = 'in_progress'
    AND (deadline_at IS NULL OR v_now <= deadline_at + interval '60 seconds');
  -- False once the test is over: the page then submits instead of saving
  RETURN jsonb_build_object('saved', FOUND, 'saved_at', v_now);
END;
$$;
REVOKE ALL ON FUNCTION public.save_test_progress(UUID, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_test_progress(UUID, JSONB) TO authenticated, anon;

-- 3. STARTING AND RESUMING (as in 20261001, plus the saved answers) ---------------------------
CREATE OR REPLACE FUNCTION public.start_test_attempt(p_test_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := public.current_user_profile_id();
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

  SELECT id, deadline_at, saved_answers, saved_at INTO v_existing_attempt
  FROM public.test_attempts
  WHERE user_id = v_user_id
    AND test_id = p_test_id
    AND status = 'in_progress'
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    IF v_existing_attempt.deadline_at IS NOT NULL
       AND v_now > (v_existing_attempt.deadline_at + interval '60 seconds') THEN
      -- The time ran out while the student was away: grade what had been saved
      PERFORM public.submit_test_attempt(v_existing_attempt.id, COALESCE(v_existing_attempt.saved_answers, '{}'::jsonb));
      UPDATE public.test_attempts SET submitted_at = v_existing_attempt.deadline_at
      WHERE id = v_existing_attempt.id;

      -- Show that result first; the next start begins a new attempt
      IF v_existing_attempt.saved_answers IS NOT NULL THEN
        RETURN jsonb_build_object('finished_attempt_id', v_existing_attempt.id);
      END IF;
    ELSE
      SELECT COUNT(*) INTO v_total_questions
      FROM public.mock_test_questions
      WHERE test_id = p_test_id;

      RETURN jsonb_build_object(
        'attempt_id', v_existing_attempt.id,
        'deadline_at', v_existing_attempt.deadline_at,
        'seconds_left', GREATEST(0, EXTRACT(EPOCH FROM v_existing_attempt.deadline_at - v_now))::int,
        'total_questions', v_total_questions,
        'saved_answers', v_existing_attempt.saved_answers,
        'saved_at', v_existing_attempt.saved_at,
        'is_resumed', true
      );
    END IF;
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
    'seconds_left', EXTRACT(EPOCH FROM v_deadline - v_now)::int,
    'duration_minutes', v_test.duration_minutes,
    'total_questions', v_total_questions,
    'is_resumed', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.start_test_attempt(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_test_attempt(uuid) TO authenticated, anon;

-- 4. RESULTS (as in 20261219000002, plus pictures and the exam's own topics) --------------------
CREATE OR REPLACE FUNCTION public.get_attempt_result_insights(p_attempt_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := public.current_user_profile_id();
  v_attempt record;
  v_min_cohort constant int := 20;
  v_cohort_ids uuid[];
  v_cohort_size int := 0;
  v_rank int;
  v_below int;
  v_percentile numeric;
  v_average numeric;
  v_topper_score numeric;
  v_topper_sections jsonb;
  v_previous_id uuid;
  v_previous_score numeric;
  v_previous_at timestamptz;
  v_questions jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, user_id, test_id, score, status, submitted_at, created_at
  INTO v_attempt
  FROM public.test_attempts
  WHERE id = p_attempt_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Attempt not found';
  END IF;

  IF v_attempt.user_id <> v_user_id AND NOT public.is_admin(v_user_id) THEN
    RAISE EXCEPTION 'Access denied to this attempt';
  END IF;

  IF v_attempt.status NOT IN ('submitted', 'timed_out') THEN
    RAISE EXCEPTION 'Attempt has not been submitted yet';
  END IF;

  -- Cohort: this attempt plus every other student's first completed attempt.
  SELECT array_agg(first_id) INTO v_cohort_ids
  FROM (
    SELECT DISTINCT ON (a.user_id) a.id AS first_id
    FROM public.test_attempts a
    WHERE a.test_id = v_attempt.test_id
      AND a.status IN ('submitted', 'timed_out')
      AND a.user_id <> v_attempt.user_id
    ORDER BY a.user_id, a.submitted_at NULLS LAST, a.created_at
  ) firsts;
  v_cohort_ids := array_append(COALESCE(v_cohort_ids, '{}'::uuid[]), v_attempt.id);
  v_cohort_size := cardinality(v_cohort_ids);

  IF v_cohort_size >= v_min_cohort THEN
    SELECT
      COUNT(*) FILTER (WHERE a.score > v_attempt.score) + 1,
      COUNT(*) FILTER (WHERE a.score < v_attempt.score),
      ROUND(AVG(a.score), 2)
    INTO v_rank, v_below, v_average
    FROM public.test_attempts a
    WHERE a.id = ANY(v_cohort_ids);

    v_percentile := ROUND(((v_below::numeric + 0.5) / v_cohort_size::numeric) * 100, 1);

    SELECT a.score, a.section_scores INTO v_topper_score, v_topper_sections
    FROM public.test_attempts a
    WHERE a.id = ANY(v_cohort_ids)
    ORDER BY a.score DESC NULLS LAST
    LIMIT 1;
  END IF;

  SELECT id, score, submitted_at INTO v_previous_id, v_previous_score, v_previous_at
  FROM public.test_attempts
  WHERE user_id = v_attempt.user_id
    AND test_id = v_attempt.test_id
    AND id <> v_attempt.id
    AND status IN ('submitted', 'timed_out')
    AND COALESCE(submitted_at, created_at) < COALESCE(v_attempt.submitted_at, v_attempt.created_at)
  ORDER BY COALESCE(submitted_at, created_at) DESC
  LIMIT 1;

  SELECT jsonb_agg(
    jsonb_build_object(
      'id', q.id,
      'order', mtq.question_order,
      'section_name', COALESCE(mtq.section_name, 'General'),
      'marks', COALESCE(mtq.marks, q.marks, 1.0),
      'negative_marks', COALESCE(mtq.negative_marks, q.negative_marks, 0.25),
      'question_text', q.question_text,
      'question_text_hi', q.question_text_hi,
      'question_image', q.question_image,
      'explanation', q.explanation,
      'explanation_hi', q.explanation_hi,
      'explanation_image', q.explanation_image_path,
      'correct_option', q.correct_option,
      'difficulty', q.difficulty,
      'subject_name', COALESCE(es.name, s.name),
      'section_id', q.section_id,
      'exam_topic_id', q.exam_topic_id,
      'topic_id', COALESCE(et.id, q.topic_id),
      'topic_name', COALESCE(et.name, t.name),
      'selected_option', ta.selected_option,
      'time_spent_seconds', COALESCE(ta.time_spent_seconds, 0),
      'marked_for_review', COALESCE(ta.marked_for_review, false),
      'cohort_correct_pct', CASE WHEN v_cohort_size >= v_min_cohort THEN (
        SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE ca.is_correct) / v_cohort_size, 0)
        FROM public.test_answers ca
        WHERE ca.attempt_id = ANY(v_cohort_ids)
          AND ca.question_id = q.id
      ) END,
      'cohort_avg_correct_seconds', CASE WHEN v_cohort_size >= v_min_cohort THEN (
        SELECT ROUND(AVG(ca.time_spent_seconds))
        FROM public.test_answers ca
        WHERE ca.attempt_id = ANY(v_cohort_ids)
          AND ca.question_id = q.id AND ca.is_correct
      ) END,
      'options', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'id', o.id,
          'option_key', o.option_key,
          'option_text', o.option_text,
          'option_text_hi', o.option_text_hi,
          'option_image', o.option_image
        ) ORDER BY o.option_key)
        FROM public.question_options o
        WHERE o.question_id = q.id
      ), '[]'::jsonb)
    ) ORDER BY mtq.section_name, mtq.question_order
  ) INTO v_questions
  FROM public.mock_test_questions mtq
  JOIN public.questions q ON q.id = mtq.question_id
  LEFT JOIN public.subjects s ON s.id = q.subject_id
  LEFT JOIN public.topics t ON t.id = q.topic_id
  LEFT JOIN public.exam_sections es ON es.id = q.section_id
  LEFT JOIN public.exam_topics et ON et.id = q.exam_topic_id
  LEFT JOIN public.test_answers ta ON ta.attempt_id = v_attempt.id AND ta.question_id = q.id
  WHERE mtq.test_id = v_attempt.test_id;

  RETURN jsonb_build_object(
    'attempt_id', v_attempt.id,
    'cohort', jsonb_build_object(
      'size', v_cohort_size,
      'min_size', v_min_cohort,
      'rank', v_rank,
      'percentile', v_percentile,
      'average_score', v_average,
      'topper_score', v_topper_score,
      'topper_section_scores', v_topper_sections
    ),
    'previous_attempt', CASE WHEN v_previous_id IS NOT NULL THEN jsonb_build_object(
      'id', v_previous_id,
      'score', v_previous_score,
      'submitted_at', v_previous_at
    ) END,
    'questions', COALESCE(v_questions, '[]'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_attempt_result_insights(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_attempt_result_insights(uuid) TO authenticated, anon;

-- 5. GUESTS (as in 20261222000004, plus 'save') ---------------------------------------------------
CREATE OR REPLACE FUNCTION public.guest_call(p_token_hash TEXT, p_action TEXT, p_args JSONB DEFAULT '{}'::jsonb)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_sub TEXT;
BEGIN
  SELECT p.clerk_user_id INTO v_sub
  FROM public.guest_sessions g
  JOIN public.profiles p ON p.id = g.profile_id AND p.is_guest
  WHERE g.token_hash = p_token_hash;
  IF v_sub IS NULL THEN
    RAISE EXCEPTION 'Guest session not found' USING ERRCODE = '28000';
  END IF;

  -- Read by current_user_profile_id(); ends with this transaction
  PERFORM set_config('request.jwt.claim.sub', v_sub, true);

  RETURN CASE p_action
    WHEN 'start' THEN public.start_test_attempt((p_args->>'test_id')::uuid)
    WHEN 'questions' THEN public.get_attempt_questions((p_args->>'attempt_id')::uuid)
    WHEN 'save' THEN public.save_test_progress((p_args->>'attempt_id')::uuid, p_args->'answers')
    WHEN 'submit' THEN public.submit_test_attempt((p_args->>'attempt_id')::uuid, p_args->'answers')
    WHEN 'result' THEN public.internal_attempt_result((p_args->>'attempt_id')::uuid)
    WHEN 'practice' THEN public.record_practice_attempts(p_args->'attempts')
    WHEN 'practice_set' THEN public.record_practice_set_attempt(
      (p_args->>'practice_set_id')::uuid, p_args->'answers', (p_args->>'time_taken_seconds')::int)
    WHEN 'practice_plan' THEN public.practice_plan(
      (p_args->>'p_exam_id')::uuid,
      CASE WHEN jsonb_typeof(p_args->'p_section_ids') = 'array'
        THEN ARRAY(SELECT jsonb_array_elements_text(p_args->'p_section_ids')::uuid) END,
      CASE WHEN jsonb_typeof(p_args->'p_topic_ids') = 'array'
        THEN ARRAY(SELECT jsonb_array_elements_text(p_args->'p_topic_ids')::uuid) END,
      (p_args->>'p_legacy_topic_id')::uuid,
      COALESCE((p_args->>'p_weak_first')::boolean, false))
  END;
END;
$$;
REVOKE ALL ON FUNCTION public.guest_call(TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.guest_call(TEXT, TEXT, JSONB) TO service_role;
