-- ============================================================================
-- Migration: 20261219000001_record_practice_attempts.sql
-- Description: Save practice / PYQ / quiz answers through one server-side function.
--
-- Why: the practice pages inserted rows into question_attempts straight from the
-- browser and ignored the result. When that insert is refused (RLS with Clerk
-- tokens) nothing is saved, yet the streak still went up, so the homepage showed
-- "0 solved" with a 3-day streak and the dashboard had no data.
--
-- record_practice_attempts():
--   * resolves the user from the session (current_user_profile_id()), never from input;
--   * grades on the server from questions.correct_option (the browser can no longer
--     send is_correct);
--   * skips ids that are not in public.questions instead of failing the batch;
--   * touches the streak and refreshes user_performance_summary only when something
--     was saved.
--
-- Safe to re-run.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.record_practice_attempts(p_attempts jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := public.current_user_profile_id();
  v_saved int := 0;
  v_correct int := 0;
  v_streak jsonb := NULL;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_attempts IS NULL OR jsonb_typeof(p_attempts) <> 'array' THEN
    RAISE EXCEPTION 'p_attempts must be a JSON array';
  END IF;

  IF jsonb_array_length(p_attempts) > 200 THEN
    RAISE EXCEPTION 'At most 200 attempts per call';
  END IF;

  WITH input AS (
    SELECT
      (a->>'question_id')::uuid AS question_id,
      upper(trim(a->>'selected_option')) AS selected_option,
      LEAST(GREATEST(COALESCE((a->>'time_spent_seconds')::int, 1), 0), 3600) AS time_spent,
      CASE
        WHEN a->>'source' IN ('practice', 'pyq', 'quiz', 'drill') THEN a->>'source'
        ELSE 'practice'
      END AS source
    FROM jsonb_array_elements(p_attempts) AS a
    WHERE jsonb_typeof(a) = 'object'
      AND (a->>'question_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND upper(trim(COALESCE(a->>'selected_option', ''))) IN ('A', 'B', 'C', 'D', 'E')
  ),
  saved AS (
    INSERT INTO public.question_attempts (
      user_id, question_id, selected_option, is_correct, time_spent_seconds,
      source, subject_id, topic_id, exam_id, created_at
    )
    SELECT
      v_user_id,
      q.id,
      i.selected_option,
      i.selected_option = upper(trim(q.correct_option)),
      i.time_spent,
      i.source,
      q.subject_id,
      q.topic_id,
      q.exam_id,
      clock_timestamp()
    FROM input i
    JOIN public.questions q ON q.id = i.question_id
    RETURNING is_correct
  )
  SELECT COUNT(*), COUNT(*) FILTER (WHERE is_correct)
  INTO v_saved, v_correct
  FROM saved;

  IF v_saved > 0 THEN
    v_streak := public.touch_streak(v_user_id);
    PERFORM public.internal_refresh_user_summary(v_user_id);
  END IF;

  RETURN jsonb_build_object(
    'saved', v_saved,
    'correct', v_correct,
    'streak', v_streak
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_practice_attempts(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_practice_attempts(jsonb) TO authenticated, anon;

-- Verification (run separately after practising one question):
--   SELECT source, is_correct, created_at
--   FROM public.question_attempts
--   WHERE user_id = (SELECT id FROM public.profiles WHERE email = '<your email>')
--   ORDER BY created_at DESC LIMIT 5;
