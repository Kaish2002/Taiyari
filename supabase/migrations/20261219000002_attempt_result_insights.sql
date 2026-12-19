-- ============================================================================
-- Migration: 20261219000002_attempt_result_insights.sql
-- Description: Everything the mock test result page needs, in one call.
--
-- Why: the result page read questions through a test_answers join (which
-- depends on several RLS policies and column grants lining up), took each
-- question's section from its subject instead of the test's section, and
-- showed made-up rank / percentile / cutoff numbers when nothing came back.
--
-- get_attempt_result_insights(p_attempt_id):
--   * resolves the user from the session; only the attempt's owner (or an admin)
--     can read it, and only once it has been submitted or timed out;
--   * returns every question of the test (ordered by section name, then the
--     question's order inside its section; the page re-sorts sections into the
--     test's own order) with its section, marks,
--     negative marks, topic, the student's answer and time, the correct option
--     and the explanation;
--   * compares the attempt with everyone else's FIRST completed attempt of the
--     same mock (so retakes do not crowd the ranking): rank, percentile, average,
--     topper score and topper section scores, and per question how many got it
--     right. Comparison figures stay null until 20 students have taken the mock;
--   * returns the student's previous completed attempt of this mock, if any.
--
-- Safe to re-run.
-- ============================================================================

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
      'explanation', q.explanation,
      'explanation_hi', q.explanation_hi,
      'correct_option', q.correct_option,
      'difficulty', q.difficulty,
      'subject_name', s.name,
      'topic_id', q.topic_id,
      'topic_name', t.name,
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
          'option_text_hi', o.option_text_hi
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
-- Same grants as submit_test_attempt: Clerk sessions can arrive as either role,
-- and the function itself refuses a caller with no profile.
GRANT EXECUTE ON FUNCTION public.get_attempt_result_insights(uuid) TO authenticated, anon;
