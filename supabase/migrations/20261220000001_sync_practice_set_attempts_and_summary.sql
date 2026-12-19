-- 1. Persistent server-graded attempts table for completed Practice Sets
CREATE TABLE IF NOT EXISTS public.practice_set_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  practice_set_id uuid NOT NULL REFERENCES public.practice_sets(id) ON DELETE CASCADE,
  score numeric(10, 2) NOT NULL DEFAULT 0,
  max_marks numeric(10, 2) NOT NULL DEFAULT 0,
  accuracy numeric(5, 2) NOT NULL DEFAULT 0,
  total_questions integer NOT NULL DEFAULT 0,
  attempted integer NOT NULL DEFAULT 0,
  correct integer NOT NULL DEFAULT 0,
  incorrect integer NOT NULL DEFAULT 0,
  skipped integer NOT NULL DEFAULT 0,
  time_taken_seconds integer NOT NULL DEFAULT 0,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_practice_set_attempts_user_submitted
  ON public.practice_set_attempts (user_id, submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_practice_set_attempts_set_id
  ON public.practice_set_attempts (practice_set_id);

ALTER TABLE public.practice_set_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own practice set attempts" ON public.practice_set_attempts;
CREATE POLICY "Users can view own practice set attempts"
  ON public.practice_set_attempts
  FOR SELECT
  TO authenticated
  USING (
    user_id = public.current_user_profile_id()
    OR public.is_admin(public.current_user_profile_id())
  );

REVOKE ALL ON public.practice_set_attempts FROM PUBLIC, anon;
GRANT SELECT ON public.practice_set_attempts TO authenticated;

-- 2. Updated internal_refresh_user_summary: combines completed mock tests,
-- completed practice sets, and standalone PYQ/practice question_attempts
-- without double-counting mock test rows (which have attempt_id IS NOT NULL).
CREATE OR REPLACE FUNCTION public.internal_refresh_user_summary(p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_total_tests int := 0;
  v_avg_score numeric := 0;
  v_best_score numeric := 0;
  v_mock_attempted int := 0;
  v_mock_correct int := 0;
  v_mock_incorrect int := 0;
  v_practice_attempted int := 0;
  v_practice_correct int := 0;
  v_practice_incorrect int := 0;
  v_attempted_questions int := 0;
  v_correct_count int := 0;
  v_incorrect_count int := 0;
  v_weighted_accuracy numeric := 0;
BEGIN
  -- Combined completed tests/sets metrics (Mock Tests + Practice Sets)
  SELECT
    COUNT(*),
    COALESCE(ROUND(AVG(score), 2), 0),
    COALESCE(MAX(score), 0)
  INTO
    v_total_tests,
    v_avg_score,
    v_best_score
  FROM (
    SELECT score
    FROM public.test_attempts
    WHERE user_id = p_user_id AND status IN ('submitted', 'timed_out')
    UNION ALL
    SELECT score
    FROM public.practice_set_attempts
    WHERE user_id = p_user_id
  ) AS all_completed;

  -- Answers from completed mock tests
  SELECT
    COUNT(*) FILTER (WHERE ans.selected_option IS NOT NULL),
    COUNT(*) FILTER (WHERE ans.is_correct = true),
    COUNT(*) FILTER (WHERE ans.is_correct = false AND ans.selected_option IS NOT NULL)
  INTO
    v_mock_attempted,
    v_mock_correct,
    v_mock_incorrect
  FROM public.test_answers ans
  JOIN public.test_attempts att ON att.id = ans.attempt_id
  WHERE att.user_id = p_user_id AND att.status IN ('submitted', 'timed_out');

  -- Standalone practice / PYQ / quiz / drill answers (attempt_id IS NULL avoids double-counting mocks)
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE is_correct = true),
    COUNT(*) FILTER (WHERE is_correct = false)
  INTO
    v_practice_attempted,
    v_practice_correct,
    v_practice_incorrect
  FROM public.question_attempts
  WHERE user_id = p_user_id AND attempt_id IS NULL;

  v_attempted_questions := v_mock_attempted + v_practice_attempted;
  v_correct_count := v_mock_correct + v_practice_correct;
  v_incorrect_count := v_mock_incorrect + v_practice_incorrect;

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
$function$;

-- 3. Server-graded RPC to record a completed Practice Set attempt
CREATE OR REPLACE FUNCTION public.record_practice_set_attempt(
  p_practice_set_id uuid,
  p_answers jsonb,
  p_time_taken_seconds integer
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_user_id uuid := public.current_user_profile_id();
  v_set record;
  v_total_q int := 0;
  v_attempted int := 0;
  v_correct int := 0;
  v_incorrect int := 0;
  v_skipped int := 0;
  v_score numeric := 0;
  v_max_marks numeric := 0;
  v_accuracy numeric := 0;
  v_time int := LEAST(GREATEST(COALESCE(p_time_taken_seconds, 1), 1), 14400);
  v_attempt_id uuid;
  v_q record;
  v_sel text;
  v_marks numeric;
  v_neg numeric;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, marks_per_question, negative_marks
  INTO v_set
  FROM public.practice_sets
  WHERE id = p_practice_set_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Practice set not found';
  END IF;

  FOR v_q IN (
    SELECT
      q.id AS question_id,
      upper(trim(q.correct_option)) AS correct_option,
      COALESCE(psq.marks, v_set.marks_per_question, 2) AS marks,
      COALESCE(psq.negative_marks, v_set.negative_marks, 0.5) AS negative_marks
    FROM public.practice_set_questions psq
    JOIN public.questions q ON q.id = psq.question_id
    WHERE psq.practice_set_id = p_practice_set_id
  ) LOOP
    v_total_q := v_total_q + 1;
    v_marks := COALESCE(v_q.marks, 2);
    v_neg := COALESCE(v_q.negative_marks, 0.5);
    v_max_marks := v_max_marks + v_marks;

    v_sel := upper(trim(COALESCE(p_answers->>v_q.question_id::text, '')));
    IF v_sel IN ('A', 'B', 'C', 'D', 'E') THEN
      v_attempted := v_attempted + 1;
      IF v_sel = v_q.correct_option THEN
        v_correct := v_correct + 1;
        v_score := v_score + v_marks;
      ELSE
        v_incorrect := v_incorrect + 1;
        v_score := v_score - v_neg;
      END IF;
    ELSE
      v_skipped := v_skipped + 1;
    END IF;
  END LOOP;

  IF v_attempted > 0 THEN
    v_accuracy := ROUND((v_correct::numeric / v_attempted::numeric) * 100, 2);
  END IF;

  INSERT INTO public.practice_set_attempts (
    user_id,
    practice_set_id,
    score,
    max_marks,
    accuracy,
    total_questions,
    attempted,
    correct,
    incorrect,
    skipped,
    time_taken_seconds,
    submitted_at
  ) VALUES (
    v_user_id,
    p_practice_set_id,
    ROUND(v_score, 2),
    ROUND(v_max_marks, 2),
    v_accuracy,
    v_total_q,
    v_attempted,
    v_correct,
    v_incorrect,
    v_skipped,
    v_time,
    clock_timestamp()
  )
  RETURNING id INTO v_attempt_id;

  PERFORM public.touch_streak(v_user_id);
  PERFORM public.internal_refresh_user_summary(v_user_id);

  RETURN jsonb_build_object(
    'id', v_attempt_id,
    'score', ROUND(v_score, 2),
    'max_marks', ROUND(v_max_marks, 2),
    'accuracy', v_accuracy,
    'time_taken_seconds', v_time
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.record_practice_set_attempt(uuid, jsonb, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_practice_set_attempt(uuid, jsonb, integer) TO authenticated;

-- 4. Refresh summary for all users who have existing practice or mock attempts
DO $$
DECLARE
  v_uid uuid;
BEGIN
  FOR v_uid IN (
    SELECT DISTINCT user_id FROM public.question_attempts
    UNION
    SELECT DISTINCT user_id FROM public.test_attempts
    UNION
    SELECT DISTINCT user_id FROM public.practice_set_attempts
  ) LOOP
    PERFORM public.internal_refresh_user_summary(v_uid);
  END LOOP;
END;
$$;
