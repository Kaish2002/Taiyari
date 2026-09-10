-- ==============================================================================
-- 20260912_phase1_safety_and_bilingual_hardening.sql
-- Phase 1 Safety & Bilingual Hardening:
-- 1. Support 'publishing' status in pyq_processing_jobs
-- 2. Partial unique index for active PYQ paper questions
-- 3. Update get_attempt_questions() to project Hindi fields
-- 4. Upgrade v_admin_questions_status view to verify option translations
-- 5. Restrict admin_code column access from anon and authenticated roles
-- ==============================================================================

-- 1. UPDATE pyq_processing_jobs STATUS CONSTRAINT
ALTER TABLE public.pyq_processing_jobs DROP CONSTRAINT IF EXISTS pyq_processing_jobs_status_check;
ALTER TABLE public.pyq_processing_jobs ADD CONSTRAINT pyq_processing_jobs_status_check
  CHECK (status IN ('uploaded', 'extracting', 'structured', 'validating', 'in_review', 'publishing', 'published', 'failed'));

-- 2. PARTIAL UNIQUE INDEX FOR PYQ QUESTIONS CONCURRENCY & INTEGRITY
CREATE UNIQUE INDEX IF NOT EXISTS idx_questions_pyq_active_unique
ON public.questions(pyq_paper_id, question_number)
WHERE pyq_paper_id IS NOT NULL AND status != 'archived';

-- 3. UPGRADE get_attempt_questions() FOR HINDI BILINGUAL SUPPORT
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
  v_is_review boolean;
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

  v_is_review := (v_attempt.status IN ('submitted', 'completed', 'expired') OR public.is_admin(v_user_id));

  -- Load test metadata (deriving total_questions dynamically)
  SELECT
    id, title, duration_minutes, total_marks, default_positive_marks, default_negative_marks, exam_id,
    (SELECT count(*)::int FROM public.mock_test_questions WHERE test_id = v_attempt.test_id) AS total_questions
  INTO v_test
  FROM public.mock_tests
  WHERE id = v_attempt.test_id;

  -- Build questions payload with bilingual support
  -- Strictly omit admin_code to prevent leakage to student clients
  -- Include explanation and explanation_hi securely during review/completed attempts
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', q.id,
      'section_name', COALESCE(mtq.section_name, 'General Intelligence & Reasoning'),
      'question_order', COALESCE(mtq.question_order, 1),
      'test_marks', COALESCE(mtq.marks, q.marks, v_test.default_positive_marks, 2.0),
      'test_negative_marks', COALESCE(mtq.negative_marks, q.negative_marks, v_test.default_negative_marks, 0.5),
      'question_text', q.question_text,
      'question_text_hi', q.question_text_hi,
      'explanation', CASE WHEN v_is_review THEN q.explanation ELSE NULL END,
      'explanation_hi', CASE WHEN v_is_review THEN q.explanation_hi ELSE NULL END,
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
              'option_text_hi', opt.option_text_hi,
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

REVOKE ALL ON FUNCTION public.get_attempt_questions(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_attempt_questions(uuid) TO authenticated;

-- 4. UPGRADE v_admin_questions_status TO FULLY VALIDATE OPTION TRANSLATIONS
CREATE OR REPLACE VIEW public.v_admin_questions_status AS
WITH opt_counts AS (
  SELECT
    question_id,
    count(*) as total_opts,
    count(*) FILTER (WHERE option_text_hi IS NOT NULL AND length(trim(option_text_hi)) > 0) as hi_opts
  FROM public.question_options
  GROUP BY question_id
)
SELECT
  q.id,
  q.admin_code,
  CASE
    WHEN (q.question_text_hi IS NOT NULL AND length(trim(q.question_text_hi)) > 0)
     AND (q.explanation_hi IS NOT NULL AND length(trim(q.explanation_hi)) > 0)
     AND COALESCE(o.total_opts, 0) > 0
     AND COALESCE(o.hi_opts, 0) = COALESCE(o.total_opts, 0)
    THEN 'complete'
    WHEN (q.question_text_hi IS NOT NULL AND length(trim(q.question_text_hi)) > 0)
      OR (q.explanation_hi IS NOT NULL AND length(trim(q.explanation_hi)) > 0)
      OR COALESCE(o.hi_opts, 0) > 0
    THEN 'partial'
    ELSE 'missing'
  END AS hindi_status
FROM public.questions q
LEFT JOIN opt_counts o ON o.question_id = q.id;

-- 5. COLUMN PRIVILEGE RESTRICTION FOR admin_code
-- First revoke table-level SELECT from anon and authenticated
REVOKE SELECT ON public.questions FROM anon, authenticated;

-- Grant column-level SELECT on all student/public question columns EXCEPT admin_code
GRANT SELECT (
  id, question_text, question_image, explanation, correct_option, difficulty,
  question_type, subject_id, topic_id, exam_id, is_pyq, year, shift, marks,
  negative_marks, language, source, status, created_at, updated_at, section_id,
  exam_topic_id, pyq_paper_id, question_number, source_page, ai_confidence,
  requires_review, created_by, updated_by, reviewed_by, published_by,
  reviewed_at, published_at, review_feedback, explanation_image_path,
  question_text_hi, explanation_hi
) ON public.questions TO anon, authenticated;

-- First revoke table-level SELECT on pyq_papers from anon and authenticated
REVOKE SELECT ON public.pyq_papers FROM anon, authenticated;

-- Grant column-level SELECT on all student/public pyq_papers columns EXCEPT admin_code
GRANT SELECT (
  id, exam_id, title, slug, year, shift, tier, language, pdf_storage_path,
  storage_bucket, file_size_bytes, has_answer_key, download_count, created_at,
  updated_at, exam_stage_id, exam_date, total_questions, total_marks,
  duration_minutes, status
) ON public.pyq_papers TO anon, authenticated;
