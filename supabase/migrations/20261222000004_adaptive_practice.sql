-- =============================================================================
-- Practice and drills that adapt to the student
-- =============================================================================
-- RUN THIS BEFORE the matching app version is deployed, after 20261222000002. It only
-- adds things, and practice on the current site keeps working.
--
--   * practice_plan() prepares a session: a queue of questions for each level, mistakes
--     that are due again, and the level to start at. The page moves between the queues as
--     the student answers (lib/practice/adaptive.ts).
--   * Inside a level: questions the student has not seen, then earlier mistakes, then
--     solved ones. Among those, PYQs asked more than once, other PYQs, questions from
--     topics that PYQs ask often, and the rest.
--   * Copies of one question (same text, options and picture) count as one.
--   * A question's level is the one the admin set, until 30 students have answered it.
--     From then on their results decide: 70% right or more is easy, under 40% is hard.
--   * A mistake is due again after 1 day (that part existed). When it is then solved in
--     practice, record_practice_attempts() now moves it on to 3, 7, 14 and 30 days, the same
--     steps the Revision page uses. Before, it stayed due until solved on that page.
-- Safe to re-run.
-- =============================================================================

-- 1. REAL DIFFICULTY ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.question_stats (
  question_id UUID PRIMARY KEY REFERENCES public.questions(id) ON DELETE CASCADE,
  students INT NOT NULL,
  correct INT NOT NULL
);
CREATE TABLE IF NOT EXISTS public.question_stats_run (
  only_row BOOLEAN PRIMARY KEY DEFAULT true CHECK (only_row),
  refreshed_at TIMESTAMPTZ NOT NULL
);
ALTER TABLE public.question_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_stats_run ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.question_stats, public.question_stats_run FROM PUBLIC, anon, authenticated;

-- Counts each student's first answer. Runs at most once a day, from the first practice
-- session of that day; other sessions do not wait for it.
CREATE OR REPLACE FUNCTION public.internal_refresh_question_stats()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.question_stats_run WHERE refreshed_at > NOW() - interval '1 day')
     OR NOT pg_try_advisory_xact_lock(hashtext('question_stats')) THEN
    RETURN;
  END IF;
  DELETE FROM public.question_stats WHERE question_id IS NOT NULL;
  INSERT INTO public.question_stats (question_id, students, correct)
  SELECT question_id, COUNT(*), COUNT(*) FILTER (WHERE is_correct)
  FROM (
    SELECT DISTINCT ON (user_id, question_id) question_id, is_correct
    FROM public.question_attempts
    WHERE selected_option IS NOT NULL
    ORDER BY user_id, question_id, created_at
  ) first_answers
  GROUP BY question_id
  HAVING COUNT(*) >= 30
  ON CONFLICT (question_id) DO UPDATE SET students = EXCLUDED.students, correct = EXCLUDED.correct;
  INSERT INTO public.question_stats_run (only_row, refreshed_at) VALUES (true, NOW())
  ON CONFLICT (only_row) DO UPDATE SET refreshed_at = NOW();
END;
$$;
REVOKE ALL ON FUNCTION public.internal_refresh_question_stats() FROM PUBLIC, anon, authenticated;

-- 2. THE PLAN FOR ONE SESSION -----------------------------------------------------------
-- Works without a login too: then there is no history and it starts at easy.
CREATE OR REPLACE FUNCTION public.practice_plan(
  p_exam_id UUID,
  p_section_ids UUID[] DEFAULT NULL,
  p_topic_ids UUID[] DEFAULT NULL,
  p_legacy_topic_id UUID DEFAULT NULL,
  p_weak_first BOOLEAN DEFAULT false,
  p_per_level INT DEFAULT 60
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user UUID := public.current_user_profile_id();
  v_limit INT := LEAST(GREATEST(COALESCE(p_per_level, 60), 1), 100);
  v_result JSONB;
BEGIN
  PERFORM public.internal_refresh_question_stats();

  WITH pool AS (
    SELECT q.id, q.exam_topic_id, q.is_pyq, q.year, q.question_image,
      CASE
        WHEN st.students >= 30 AND st.correct >= st.students * 0.7 THEN 'easy'
        WHEN st.students >= 30 AND st.correct < st.students * 0.4 THEN 'hard'
        WHEN st.students >= 30 THEN 'medium'
        ELSE COALESCE(q.difficulty, 'medium')
      END AS level,
      lower(regexp_replace(q.question_text, '[[:space:].,;:!?''"]+', '', 'g')) AS text_key
    FROM public.questions q
    LEFT JOIN public.question_stats st ON st.question_id = q.id
    WHERE q.exam_id = p_exam_id
      AND q.status = 'published'
      -- Made for a mock test: nobody should meet it before the test
      AND q.origin_type IS DISTINCT FROM 'mock'
      AND CASE
        WHEN p_topic_ids IS NOT NULL THEN
          q.exam_topic_id = ANY(p_topic_ids)
          OR (q.exam_topic_id IS NULL AND q.topic_id = p_legacy_topic_id)
        WHEN p_legacy_topic_id IS NOT NULL THEN q.topic_id = p_legacy_topic_id
        WHEN p_section_ids IS NOT NULL THEN q.section_id = ANY(p_section_ids)
        ELSE true
      END
  ),
  counted AS (
    SELECT p.*, COUNT(*) OVER (PARTITION BY text_key) AS same_text FROM pool p
  ),
  keyed AS (
    -- Many questions share a text ("Which statement is correct?"): compare the options too
    SELECT c.id, c.exam_topic_id, c.is_pyq, c.year, c.level,
      CASE WHEN c.same_text = 1 THEN c.id::text ELSE
        md5(c.text_key || '|' || COALESCE(c.question_image, '') || '|' || COALESCE((
          SELECT string_agg(lower(btrim(o.option_text)), '|' ORDER BY lower(btrim(o.option_text)))
          FROM public.question_options o WHERE o.question_id = c.id
        ), ''))
      END AS key
    FROM counted c
  ),
  history AS (
    SELECT DISTINCT ON (k.key) k.key, a.is_correct, a.created_at
    FROM public.question_attempts a
    JOIN keyed k ON k.id = a.question_id
    WHERE a.user_id = v_user AND a.selected_option IS NOT NULL
    ORDER BY k.key, a.created_at DESC
  ),
  asked AS (
    SELECT key, COUNT(DISTINCT year) FILTER (WHERE is_pyq) AS years FROM keyed GROUP BY key
  ),
  topic_pyqs AS (
    SELECT exam_topic_id, COUNT(*) AS n
    FROM public.questions
    WHERE exam_id = p_exam_id AND is_pyq AND status = 'published' AND exam_topic_id IS NOT NULL
    GROUP BY exam_topic_id
  ),
  weak AS (
    SELECT q.exam_topic_id
    FROM public.question_attempts a
    JOIN public.questions q ON q.id = a.question_id
    WHERE a.user_id = v_user AND q.exam_id = p_exam_id
      AND q.exam_topic_id IS NOT NULL AND a.selected_option IS NOT NULL
    GROUP BY q.exam_topic_id
    HAVING COUNT(*) >= 5 AND COUNT(*) FILTER (WHERE a.is_correct) < COUNT(*) * 0.6
  ),
  one_each AS (
    SELECT DISTINCT ON (key) * FROM keyed ORDER BY key, is_pyq DESC, year DESC NULLS LAST, id
  ),
  ranked AS (
    SELECT o.id, o.level,
      ROW_NUMBER() OVER (
        PARTITION BY o.level
        ORDER BY
          CASE WHEN h.key IS NULL THEN 0 WHEN NOT h.is_correct THEN 1 ELSE 2 END,
          CASE WHEN h.is_correct THEN h.created_at END NULLS FIRST,
          CASE WHEN p_weak_first AND w.exam_topic_id IS NOT NULL THEN 0 ELSE 1 END,
          CASE
            WHEN o.is_pyq AND s.years > 1 THEN 0
            WHEN o.is_pyq THEN 1
            WHEN t.n >= (SELECT AVG(n) FROM topic_pyqs) THEN 2
            ELSE 3
          END,
          random()
      ) AS place
    FROM one_each o
    JOIN asked s ON s.key = o.key
    LEFT JOIN history h ON h.key = o.key
    LEFT JOIN topic_pyqs t ON t.exam_topic_id = o.exam_topic_id
    LEFT JOIN weak w ON w.exam_topic_id = o.exam_topic_id
  ),
  due AS (
    SELECT r.question_id AS id, k.level, r.times_failed, r.next_review_at
    FROM public.user_question_revision r
    JOIN keyed k ON k.id = r.question_id
    WHERE r.user_id = v_user AND NOT r.mastered AND r.next_review_at <= NOW()
    ORDER BY r.times_failed DESC, r.next_review_at
    LIMIT 20
  ),
  last_two AS (
    SELECT k.level, a.is_correct, ROW_NUMBER() OVER (ORDER BY a.created_at DESC, a.id) AS n
    FROM public.question_attempts a
    JOIN keyed k ON k.id = a.question_id
    WHERE a.user_id = v_user AND a.selected_option IS NOT NULL
    ORDER BY a.created_at DESC, a.id
    LIMIT 2
  ),
  start AS (
    SELECT
      MAX(CASE level WHEN 'easy' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END) FILTER (WHERE n = 1) AS last_level,
      -- Two right or two wrong at one level: the student had just earned the next one
      CASE WHEN COUNT(*) = 2 AND MIN(level) = MAX(level) THEN
        CASE WHEN bool_and(is_correct) THEN 1 WHEN NOT bool_or(is_correct) THEN -1 ELSE 0 END
      ELSE 0 END AS step
    FROM last_two
  )
  SELECT jsonb_build_object(
    'start_level', (
      SELECT (ARRAY['easy', 'medium', 'hard'])[LEAST(GREATEST(COALESCE(last_level + step, 1), 1), 3)] FROM start
    ),
    'total', (SELECT COUNT(*) FROM one_each),
    'due', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', id, 'level', level) ORDER BY times_failed DESC, next_review_at) FROM due
    ), '[]'::jsonb),
    'easy', COALESCE((SELECT jsonb_agg(id ORDER BY place) FROM ranked WHERE level = 'easy' AND place <= v_limit), '[]'::jsonb),
    'medium', COALESCE((SELECT jsonb_agg(id ORDER BY place) FROM ranked WHERE level = 'medium' AND place <= v_limit), '[]'::jsonb),
    'hard', COALESCE((SELECT jsonb_agg(id ORDER BY place) FROM ranked WHERE level = 'hard' AND place <= v_limit), '[]'::jsonb)
  ) INTO v_result;
  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.practice_plan(UUID, UUID[], UUID[], UUID, BOOLEAN, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.practice_plan(UUID, UUID[], UUID[], UUID, BOOLEAN, INT) TO anon, authenticated, service_role;

-- 3. MISTAKES COME BACK -----------------------------------------------------------------
-- As in 20261219000001, plus moving solved mistakes on at the end.
CREATE OR REPLACE FUNCTION public.record_practice_attempts(p_attempts jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := public.current_user_profile_id();
  v_answers jsonb;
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
    RETURNING question_id, is_correct
  )
  SELECT COUNT(*), COUNT(*) FILTER (WHERE is_correct),
    jsonb_agg(jsonb_build_object('id', question_id, 'ok', is_correct))
  INTO v_saved, v_correct, v_answers
  FROM saved;

  IF v_saved > 0 THEN
    -- Wrong answers are planned for tomorrow by trg_question_attempts_revision.
    -- A right answer moves a question on, but only when it was due: solving it twice in
    -- one evening does not show that it was remembered
    UPDATE public.user_question_revision r SET
      revision_level = r.revision_level + 1,
      next_review_at = NOW() + (CASE r.revision_level WHEN 0 THEN 3 WHEN 1 THEN 7 WHEN 2 THEN 14 WHEN 3 THEN 30 ELSE 90 END) * interval '1 day',
      mastered = r.revision_level + 1 >= 5,
      last_reviewed_at = NOW(), last_result = true, times_reviewed = r.times_reviewed + 1, updated_at = NOW()
    WHERE r.user_id = v_user_id AND NOT r.mastered AND r.next_review_at <= NOW()
      AND r.question_id IN (SELECT (x->>'id')::uuid FROM jsonb_array_elements(v_answers) x WHERE (x->>'ok')::boolean);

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

-- 4. GUESTS -------------------------------------------------------------------------------
-- As in 20261222000002, plus 'practice_plan'.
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
