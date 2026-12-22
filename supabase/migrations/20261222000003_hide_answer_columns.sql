-- =============================================================================
-- Close the answer columns of public.questions
-- =============================================================================
-- RUN THIS AFTER the app version that comes with it is live. The version before it still
-- reads these columns in the browser, so its practice pages would show no questions.
--
-- Until now anyone with the site's public key could read the correct option of every
-- published question, including those of a mock test they were about to take.
--
--   * Students get an answer from POST /api/practice/solutions after answering, or from
--     get_attempt_result_insights() after submitting a test.
--   * Admin pages use admin_get_question_answers().
--   * get_personalized_feed() no longer returns answers, drafts, or mock test questions.
--
-- To undo: GRANT SELECT (correct_option, explanation, explanation_hi, explanation_image_path)
--          ON public.questions TO anon, authenticated;
-- Safe to re-run.
-- =============================================================================

REVOKE SELECT (correct_option, explanation, explanation_hi, explanation_image_path)
  ON public.questions FROM anon, authenticated;

-- The feed itself is unchanged; it moves behind a function that removes the answers.
DO $$
BEGIN
  IF to_regprocedure('public.internal_personalized_feed(uuid, integer, uuid)') IS NULL THEN
    ALTER FUNCTION public.get_personalized_feed(uuid, integer, uuid) RENAME TO internal_personalized_feed;
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.internal_personalized_feed(uuid, integer, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_personalized_feed(
  p_user_id UUID,
  p_limit INTEGER DEFAULT 20,
  p_topic_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(
    jsonb_agg(
      f.item - 'correct_option' - 'explanation' - 'explanation_hi' - 'explanation_image_path'
      ORDER BY f.position
    ),
    '[]'::jsonb
  )
  FROM jsonb_array_elements(
    COALESCE(public.internal_personalized_feed(p_user_id, p_limit, p_topic_id), '[]'::jsonb)
  ) WITH ORDINALITY AS f(item, position)
  JOIN public.questions q ON q.id = (f.item->>'id')::uuid
  WHERE q.status = 'published'
    AND q.origin_type IS DISTINCT FROM 'mock';
$$;
REVOKE ALL ON FUNCTION public.get_personalized_feed(uuid, integer, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_personalized_feed(uuid, integer, uuid) TO authenticated, service_role;

-- Verification (should return no rows):
--   SELECT grantee, column_name FROM information_schema.column_privileges
--   WHERE table_name = 'questions' AND privilege_type = 'SELECT'
--     AND grantee IN ('anon', 'authenticated')
--     AND column_name IN ('correct_option', 'explanation', 'explanation_hi', 'explanation_image_path');
