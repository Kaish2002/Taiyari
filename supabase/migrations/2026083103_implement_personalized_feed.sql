-- ==============================================================================
-- 20260831_implement_personalized_feed.sql
-- True Two-Stage Target-Exam Personalization & Adaptive Question Engine
-- ==============================================================================

-- 1. DATABASE INDEXES FOR HIGH-PERFORMANCE RECOMMENDATION QUERIES
CREATE INDEX IF NOT EXISTS idx_question_attempts_user_topic ON public.question_attempts(user_id, topic_id);
CREATE INDEX IF NOT EXISTS idx_question_attempts_user_question ON public.question_attempts(user_id, question_id);
CREATE INDEX IF NOT EXISTS idx_question_attempts_user_created ON public.question_attempts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_questions_topic_exam_diff ON public.questions(topic_id, exam_id, difficulty);

-- 2. PER-USER TOPIC MASTERY VIEW (Grouped strictly by user_id, topic_id)
CREATE OR REPLACE VIEW public.user_topic_mastery AS
SELECT 
  user_id,
  topic_id,
  (array_agg(subject_id))[1] AS subject_id,
  (array_agg(exam_id))[1] AS exam_id,
  COUNT(*)::int AS total_attempts,
  COUNT(*) FILTER (WHERE is_correct = true)::int AS correct_attempts,
  COUNT(*) FILTER (WHERE is_correct = false)::int AS incorrect_attempts,
  ROUND((COUNT(*) FILTER (WHERE is_correct = true)::numeric / COUNT(*)::numeric) * 100, 2) AS accuracy,
  MAX(created_at) AS last_attempted_at,
  ROUND(
    (COUNT(*) FILTER (WHERE is_correct = true AND created_at >= NOW() - INTERVAL '14 days')::numeric / 
     NULLIF(COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '14 days'), 0)::numeric) * 100, 2
  ) AS recent_accuracy,
  LEAST(100, GREATEST(0, ROUND(
    (COUNT(*) FILTER (WHERE is_correct = true)::numeric / COUNT(*)::numeric) * 80 +
    LEAST(COUNT(*)::numeric * 2, 20)
  , 2))) AS mastery_score
FROM public.question_attempts
WHERE topic_id IS NOT NULL
GROUP BY user_id, topic_id;

-- 3. TWO-STAGE PERSONALIZED QUESTION RECOMMENDATION RPC
CREATE OR REPLACE FUNCTION public.get_personalized_feed(
  p_user_id uuid,
  p_limit int DEFAULT 20,
  p_topic_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_caller uuid := COALESCE(auth.uid(), p_user_id);
  v_target_exams text[] := '{}';
  v_user_overall_acc numeric := 0;
  v_user_total_q int := 0;
  v_result jsonb;
BEGIN
  -- Security check: Require caller authentication & forbid unauthorized cross-user access
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_user_id AND NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  -- Load user target exams from profiles
  SELECT COALESCE(target_exams, '{}'::text[])
  INTO v_target_exams
  FROM public.profiles
  WHERE id = p_user_id;

  -- Load user overall accuracy and total questions attempted
  SELECT 
    COALESCE(ROUND((COUNT(*) FILTER (WHERE is_correct = true)::numeric / NULLIF(COUNT(*), 0)::numeric) * 100, 2), 0),
    COUNT(*)::int
  INTO v_user_overall_acc, v_user_total_q
  FROM public.question_attempts
  WHERE user_id = p_user_id;

  -- STAGE 1 & STAGE 2 SELECTION QUERY
  WITH user_topic_stats AS (
    SELECT topic_id, accuracy, total_attempts
    FROM public.user_topic_mastery
    WHERE user_id = p_user_id
  ),
  recent_user_questions AS (
    SELECT 
      question_id,
      bool_or(is_correct) AS has_correct,
      MAX(created_at) AS last_answered
    FROM public.question_attempts
    WHERE user_id = p_user_id
    GROUP BY question_id
  ),

  -- STAGE 1 CANDIDATES: Questions matching user target_exams (or all if target_exams is empty)
  stage1_candidates AS (
    SELECT 
      q.id AS question_id,
      q.question_text,
      q.question_image,
      q.explanation,
      q.correct_option,
      q.difficulty,
      q.question_type,
      q.subject_id,
      q.topic_id,
      q.exam_id,
      q.is_pyq,
      q.year,
      q.shift,
      q.marks,
      q.negative_marks,
      q.language,
      q.source,
      q.status,
      q.created_at,

      -- Weak Topic Priority Score (Max 40 pts)
      (
        CASE 
          WHEN p_topic_id IS NOT NULL AND q.topic_id = p_topic_id THEN 40.0
          WHEN ut.topic_id IS NOT NULL AND ut.accuracy < 65.0 THEN (65.0 - ut.accuracy) * 0.615
          WHEN ut.topic_id IS NOT NULL AND ut.accuracy >= 65.0 THEN GREATEST(0.0, 15.0 - (ut.accuracy - 65.0) * 0.4)
          ELSE 20.0
        END
      ) AS weak_topic_score,

      -- Adaptive Difficulty Score (Max 20 pts)
      (
        CASE 
          WHEN v_user_total_q = 0 OR COALESCE(ut.accuracy, v_user_overall_acc) < 50.0 THEN
            CASE WHEN q.difficulty = 'easy' THEN 20.0 WHEN q.difficulty = 'medium' THEN 12.0 ELSE 5.0 END
          WHEN COALESCE(ut.accuracy, v_user_overall_acc) BETWEEN 50.0 AND 75.0 THEN
            CASE WHEN q.difficulty = 'medium' THEN 20.0 WHEN q.difficulty = 'easy' THEN 12.0 ELSE 10.0 END
          ELSE
            CASE WHEN q.difficulty = 'hard' THEN 20.0 WHEN q.difficulty = 'medium' THEN 14.0 ELSE 5.0 END
        END
      ) AS difficulty_score,

      -- Freshness Score (Max 10 pts)
      (
        CASE 
          WHEN rq.question_id IS NULL THEN 10.0
          WHEN rq.has_correct = false THEN 7.0
          WHEN rq.last_answered >= NOW() - INTERVAL '14 days' THEN -15.0
          ELSE 2.0
        END
      ) AS freshness_score,

      1 AS stage_priority -- Priority 1: Target Exam Candidate
    FROM public.questions q
    LEFT JOIN user_topic_stats ut ON ut.topic_id = q.topic_id
    LEFT JOIN recent_user_questions rq ON rq.question_id = q.id
    WHERE 
      (cardinality(v_target_exams) = 0 OR q.exam_id::text = ANY(v_target_exams) OR EXISTS (
        SELECT 1 FROM public.exams e WHERE e.id = q.exam_id AND (e.slug = ANY(v_target_exams) OR e.name = ANY(v_target_exams))
      ))
      AND (p_topic_id IS NULL OR q.topic_id = p_topic_id)
  ),
  ranked_stage1 AS (
    SELECT 
      sc1.*,
      (sc1.weak_topic_score + sc1.difficulty_score + sc1.freshness_score + 30.0) AS recommendation_score
    FROM stage1_candidates sc1
    ORDER BY (sc1.weak_topic_score + sc1.difficulty_score + sc1.freshness_score) DESC, random()
    LIMIT p_limit
  ),

  -- STAGE 2 FALLBACK CANDIDATES: Executed only to fill remaining slots if Stage 1 count < p_limit
  stage1_ids AS (
    SELECT question_id FROM ranked_stage1
  ),
  stage2_candidates AS (
    SELECT 
      q.id AS question_id,
      q.question_text,
      q.question_image,
      q.explanation,
      q.correct_option,
      q.difficulty,
      q.question_type,
      q.subject_id,
      q.topic_id,
      q.exam_id,
      q.is_pyq,
      q.year,
      q.shift,
      q.marks,
      q.negative_marks,
      q.language,
      q.source,
      q.status,
      q.created_at,

      (
        CASE 
          WHEN p_topic_id IS NOT NULL AND q.topic_id = p_topic_id THEN 40.0
          WHEN ut.topic_id IS NOT NULL AND ut.accuracy < 65.0 THEN (65.0 - ut.accuracy) * 0.615
          WHEN ut.topic_id IS NOT NULL AND ut.accuracy >= 65.0 THEN GREATEST(0.0, 15.0 - (ut.accuracy - 65.0) * 0.4)
          ELSE 20.0
        END
      ) AS weak_topic_score,

      (
        CASE 
          WHEN v_user_total_q = 0 OR COALESCE(ut.accuracy, v_user_overall_acc) < 50.0 THEN
            CASE WHEN q.difficulty = 'easy' THEN 20.0 WHEN q.difficulty = 'medium' THEN 12.0 ELSE 5.0 END
          WHEN COALESCE(ut.accuracy, v_user_overall_acc) BETWEEN 50.0 AND 75.0 THEN
            CASE WHEN q.difficulty = 'medium' THEN 20.0 WHEN q.difficulty = 'easy' THEN 12.0 ELSE 10.0 END
          ELSE
            CASE WHEN q.difficulty = 'hard' THEN 20.0 WHEN q.difficulty = 'medium' THEN 14.0 ELSE 5.0 END
        END
      ) AS difficulty_score,

      (
        CASE 
          WHEN rq.question_id IS NULL THEN 10.0
          WHEN rq.has_correct = false THEN 7.0
          WHEN rq.last_answered >= NOW() - INTERVAL '14 days' THEN -15.0
          ELSE 2.0
        END
      ) AS freshness_score,

      -- Fallback ranking: General current affairs (q.exam_id IS NULL) prioritized over other exams
      (CASE WHEN q.exam_id IS NULL THEN 2 ELSE 3 END) AS stage_priority
    FROM public.questions q
    LEFT JOIN user_topic_stats ut ON ut.topic_id = q.topic_id
    LEFT JOIN recent_user_questions rq ON rq.question_id = q.id
    WHERE 
      q.id NOT IN (SELECT question_id FROM stage1_ids)
      AND (p_topic_id IS NULL OR q.topic_id = p_topic_id)
  ),
  ranked_stage2 AS (
    SELECT 
      sc2.*,
      (sc2.weak_topic_score + sc2.difficulty_score + sc2.freshness_score + (CASE WHEN sc2.exam_id IS NULL THEN 10.0 ELSE 0.0 END)) AS recommendation_score
    FROM stage2_candidates sc2
    ORDER BY 
      sc2.stage_priority ASC,
      (sc2.weak_topic_score + sc2.difficulty_score + sc2.freshness_score) DESC,
      random()
    LIMIT GREATEST(0, p_limit - (SELECT COUNT(*)::int FROM ranked_stage1))
  ),

  -- COMBINE STAGE 1 AND STAGE 2 CANDIDATES STRICTLY ORDERED BY STAGE PRIORITY
  combined_feed AS (
    SELECT * FROM ranked_stage1
    UNION ALL
    SELECT * FROM ranked_stage2
    ORDER BY stage_priority ASC, recommendation_score DESC
  )
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', cf.question_id,
      'question_text', cf.question_text,
      'question_image', cf.question_image,
      'explanation', cf.explanation,
      'correct_option', cf.correct_option,
      'difficulty', cf.difficulty,
      'question_type', cf.question_type,
      'subject_id', cf.subject_id,
      'topic_id', cf.topic_id,
      'exam_id', cf.exam_id,
      'is_pyq', cf.is_pyq,
      'year', cf.year,
      'shift', cf.shift,
      'marks', cf.marks,
      'negative_marks', cf.negative_marks,
      'stage_priority', cf.stage_priority,
      'is_target_exam', (cf.stage_priority = 1),
      'recommendation_score', ROUND(cf.recommendation_score::numeric, 2),
      'subject', (SELECT jsonb_build_object('id', s.id, 'name', s.name, 'slug', s.slug) FROM public.subjects s WHERE s.id = cf.subject_id),
      'topic', (SELECT jsonb_build_object('id', t.id, 'name', t.name, 'slug', t.slug) FROM public.topics t WHERE t.id = cf.topic_id),
      'exam', (SELECT jsonb_build_object('id', e.id, 'name', e.name, 'slug', e.slug) FROM public.exams e WHERE e.id = cf.exam_id),
      'options', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('id', opt.id, 'option_key', opt.option_key, 'option_text', opt.option_text, 'option_image', opt.option_image) ORDER BY opt.option_key)
        FROM public.question_options opt WHERE opt.question_id = cf.question_id
      ), '[]'::jsonb)
    )
  ) INTO v_result
  FROM combined_feed cf;

  RETURN COALESCE(v_result, '[]'::jsonb);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_personalized_feed(uuid, int, uuid) TO authenticated;
