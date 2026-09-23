-- Migration: 20261001_clerk_student_rls.sql
-- Description: Implement Clerk-compatible Student RLS and functions while preserving legacy Supabase Auth compatibility

BEGIN;

-- ============================================================================
-- STEP 1: DUAL-AUTH current_user_profile_id()
-- ============================================================================
CREATE OR REPLACE FUNCTION public.current_user_profile_id()
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_sub text;
  v_profile_id uuid;
BEGIN
  -- 1. Try request.jwt.claim.sub
  v_sub := nullif(current_setting('request.jwt.claim.sub', true), '');

  -- 2. Fall back to auth.jwt()->>'sub'
  IF v_sub IS NULL THEN
    BEGIN
      v_sub := auth.jwt()->>'sub';
    EXCEPTION WHEN OTHERS THEN
      v_sub := NULL;
    END;
  END IF;

  IF v_sub IS NULL THEN
    RETURN NULL;
  END IF;

  -- 3. Match against Clerk user ID (sub = 'user_...')
  SELECT id INTO v_profile_id
  FROM public.profiles
  WHERE clerk_user_id = v_sub
  LIMIT 1;

  IF v_profile_id IS NOT NULL THEN
    RETURN v_profile_id;
  END IF;

  -- 4. Fall back to legacy Supabase Auth UUID (sub = '<uuid>')
  IF v_sub ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    SELECT id INTO v_profile_id
    FROM public.profiles
    WHERE id = v_sub::uuid
    LIMIT 1;

    IF v_profile_id IS NOT NULL THEN
      RETURN v_profile_id;
    END IF;
  END IF;

  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.current_user_profile_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_profile_id() TO authenticated, anon;


-- ============================================================================
-- STEP 2: SAFE is_super_admin() AND is_admin() ADAPTERS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_super_admin(check_user_id uuid DEFAULT public.current_user_profile_id())
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF check_user_id IS NULL THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = check_user_id AND LOWER(email) = 'kaishmd2002@gmail.com'
  ) THEN
    RETURN true;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = check_user_id AND role_id = 'super_admin' AND status = 'active'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid DEFAULT public.current_user_profile_id())
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF check_user_id IS NULL THEN
    RETURN false;
  END IF;

  -- 1. Super admin check (email or super_admin role)
  IF public.is_super_admin(check_user_id) THEN
    RETURN true;
  END IF;

  -- 2. Active record in admin_users with administrative role
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'admin_users'
  ) THEN
    RETURN EXISTS (
      SELECT 1 FROM public.admin_users
      WHERE user_id = check_user_id
        AND status = 'active'
        AND role_id IN ('super_admin', 'admin', 'moderator')
    );
  END IF;

  RETURN false;
END;
$$;

REVOKE ALL ON FUNCTION public.is_super_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO authenticated, anon;
REVOKE ALL ON FUNCTION public.is_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated, anon;


-- ============================================================================
-- STEP 3: FOREIGN KEY REALIGNMENT
-- Re-point user_id in daily_study_plan_tasks and user_question_revision to public.profiles(id)
-- ============================================================================
ALTER TABLE public.daily_study_plan_tasks
  DROP CONSTRAINT IF EXISTS daily_study_plan_tasks_user_id_fkey,
  ADD CONSTRAINT daily_study_plan_tasks_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.user_question_revision
  DROP CONSTRAINT IF EXISTS user_question_revision_user_id_fkey,
  ADD CONSTRAINT user_question_revision_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.question_attempts
  DROP CONSTRAINT IF EXISTS question_attempts_source_check,
  ADD CONSTRAINT question_attempts_source_check
    CHECK (source = ANY (ARRAY['practice'::text, 'pyq'::text, 'mock_test'::text, 'quiz'::text, 'drill'::text, 'revision'::text]));


-- ============================================================================
-- STEP 4: TRIGGER FUNCTION UPDATE
-- Update prevent_role_self_escalation() to use current_user_profile_id()
-- ============================================================================
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_current_user_id uuid;
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    v_current_user_id := public.current_user_profile_id();
    IF v_current_user_id IS NOT NULL THEN
      IF NOT public.is_admin(v_current_user_id) OR v_current_user_id = OLD.id THEN
        RAISE EXCEPTION 'role cannot be modified by this user';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;


-- ============================================================================
-- STEP 5: STUDENT STORED PROCEDURES UPDATE
-- ============================================================================

-- 5.1 touch_streak
DROP FUNCTION IF EXISTS public.touch_streak();
CREATE OR REPLACE FUNCTION public.touch_streak(p_user_id uuid DEFAULT public.current_user_profile_id())
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := COALESCE(p_user_id, public.current_user_profile_id());
  v_today_ist date := (NOW() AT TIME ZONE 'Asia/Kolkata')::date;
  v_profile record;
  v_new_streak int;
  v_new_longest int;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT streak_count, longest_streak, last_active_date
  INTO v_profile
  FROM public.profiles
  WHERE id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  IF v_profile.last_active_date IS NULL THEN
    v_new_streak := 1;
  ELSIF v_profile.last_active_date = v_today_ist THEN
    v_new_streak := GREATEST(COALESCE(v_profile.streak_count, 1), 1);
  ELSIF v_profile.last_active_date = (v_today_ist - 1) THEN
    v_new_streak := GREATEST(COALESCE(v_profile.streak_count, 0), 0) + 1;
  ELSE
    v_new_streak := 1;
  END IF;

  v_new_longest := GREATEST(COALESCE(v_profile.longest_streak, 0), v_new_streak);

  UPDATE public.profiles SET
    streak_count = v_new_streak,
    longest_streak = v_new_longest,
    last_active_date = v_today_ist,
    updated_at = NOW()
  WHERE id = v_user_id;

  RETURN jsonb_build_object(
    'streak_count', v_new_streak,
    'longest_streak', v_new_longest,
    'last_active_date', v_today_ist
  );
END;
$$;

REVOKE ALL ON FUNCTION public.touch_streak(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.touch_streak(uuid) TO authenticated, anon;


-- 5.2 record_question_revision_attempt
CREATE OR REPLACE FUNCTION public.record_question_revision_attempt(
  p_question_id uuid,
  p_selected_option text,
  p_time_spent_seconds integer DEFAULT 15
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := public.current_user_profile_id();
  v_correct_option TEXT;
  v_explanation TEXT;
  v_subject_id UUID;
  v_topic_id UUID;
  v_exam_id UUID;
  v_is_correct BOOLEAN;
  v_existing RECORD;
  v_new_level INT;
  v_mastered BOOLEAN := false;
  v_next_review_at TIMESTAMPTZ;
  v_days INT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT correct_option, explanation, subject_id, topic_id, exam_id
  INTO v_correct_option, v_explanation, v_subject_id, v_topic_id, v_exam_id
  FROM public.questions
  WHERE id = p_question_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question not found';
  END IF;

  v_is_correct := (UPPER(TRIM(p_selected_option)) = UPPER(TRIM(v_correct_option)));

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
    created_at
  ) VALUES (
    v_user_id,
    p_question_id,
    p_selected_option,
    v_is_correct,
    COALESCE(p_time_spent_seconds, 15),
    'revision',
    v_subject_id,
    v_topic_id,
    v_exam_id,
    clock_timestamp()
  );

  PERFORM public.touch_streak(v_user_id);
  PERFORM public.internal_refresh_user_summary(v_user_id);

  SELECT * INTO v_existing
  FROM public.user_question_revision
  WHERE user_id = v_user_id AND question_id = p_question_id;

  IF v_is_correct THEN
    v_new_level := COALESCE(v_existing.revision_level, 0) + 1;
    IF v_new_level >= 5 THEN
      v_mastered := true;
      v_next_review_at := clock_timestamp() + interval '90 days';
    ELSE
      v_days := CASE v_new_level
        WHEN 1 THEN 3
        WHEN 2 THEN 7
        WHEN 3 THEN 14
        WHEN 4 THEN 30
        ELSE 30
      END;
      v_next_review_at := clock_timestamp() + (v_days || ' days')::interval;
    END IF;

    INSERT INTO public.user_question_revision (
      user_id,
      question_id,
      revision_level,
      next_review_at,
      last_reviewed_at,
      last_result,
      times_reviewed,
      times_failed,
      mastered,
      created_at,
      updated_at
    ) VALUES (
      v_user_id,
      p_question_id,
      v_new_level,
      v_next_review_at,
      clock_timestamp(),
      true,
      1,
      0,
      v_mastered,
      clock_timestamp(),
      clock_timestamp()
    )
    ON CONFLICT (user_id, question_id) DO UPDATE SET
      revision_level = v_new_level,
      next_review_at = v_next_review_at,
      last_reviewed_at = clock_timestamp(),
      last_result = true,
      times_reviewed = public.user_question_revision.times_reviewed + 1,
      mastered = v_mastered,
      updated_at = clock_timestamp();
  ELSE
    v_new_level := 0;
    v_mastered := false;
    v_next_review_at := clock_timestamp() + interval '1 day';

    INSERT INTO public.user_question_revision (
      user_id,
      question_id,
      revision_level,
      next_review_at,
      last_reviewed_at,
      last_result,
      times_reviewed,
      times_failed,
      mastered,
      created_at,
      updated_at
    ) VALUES (
      v_user_id,
      p_question_id,
      0,
      v_next_review_at,
      clock_timestamp(),
      false,
      1,
      1,
      false,
      clock_timestamp(),
      clock_timestamp()
    )
    ON CONFLICT (user_id, question_id) DO UPDATE SET
      revision_level = 0,
      next_review_at = v_next_review_at,
      last_reviewed_at = clock_timestamp(),
      last_result = false,
      times_reviewed = public.user_question_revision.times_reviewed + 1,
      times_failed = public.user_question_revision.times_failed + 1,
      mastered = false,
      updated_at = clock_timestamp();
  END IF;

  RETURN jsonb_build_object(
    'is_correct', v_is_correct,
    'correct_option', v_correct_option,
    'explanation', v_explanation,
    'revision_level', v_new_level,
    'next_review_at', v_next_review_at,
    'mastered', v_mastered
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_question_revision_attempt(uuid, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_question_revision_attempt(uuid, text, integer) TO authenticated, anon;


-- 5.3 get_personalized_feed
CREATE OR REPLACE FUNCTION public.get_personalized_feed(
  p_user_id uuid,
  p_limit integer DEFAULT 20,
  p_topic_id uuid DEFAULT NULL::uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid := public.current_user_profile_id();
  v_target_exams text[] := '{}';
  v_user_overall_acc numeric := 0;
  v_user_total_q int := 0;
  v_result jsonb;
BEGIN
  -- Security check: Require caller authentication & forbid unauthorized cross-user access
  IF v_caller IS NOT NULL AND v_caller <> p_user_id AND NOT public.is_admin(v_caller) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT COALESCE(target_exams, '{}'::text[])
  INTO v_target_exams
  FROM public.profiles
  WHERE id = p_user_id;

  SELECT
    COALESCE(ROUND((COUNT(*) FILTER (WHERE is_correct = true)::numeric / NULLIF(COUNT(*), 0)::numeric) * 100, 2), 0),
    COUNT(*)::int
  INTO v_user_overall_acc, v_user_total_q
  FROM public.question_attempts
  WHERE user_id = p_user_id;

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
      1 AS stage_priority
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

REVOKE ALL ON FUNCTION public.get_personalized_feed(uuid, integer, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_personalized_feed(uuid, integer, uuid) TO authenticated, anon;


-- 5.4 start_test_attempt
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

  SELECT id, deadline_at INTO v_existing_attempt
  FROM public.test_attempts
  WHERE user_id = v_user_id
    AND test_id = p_test_id
    AND status = 'in_progress'
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    IF v_existing_attempt.deadline_at IS NOT NULL
       AND v_now > (v_existing_attempt.deadline_at + interval '60 seconds') THEN
      UPDATE public.test_attempts SET
        status = 'timed_out',
        submitted_at = v_existing_attempt.deadline_at
      WHERE id = v_existing_attempt.id;

      PERFORM public.internal_refresh_user_summary(v_user_id);
    ELSE
      SELECT COUNT(*) INTO v_total_questions
      FROM public.mock_test_questions
      WHERE test_id = p_test_id;

      RETURN jsonb_build_object(
        'attempt_id', v_existing_attempt.id,
        'deadline_at', v_existing_attempt.deadline_at,
        'total_questions', v_total_questions,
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
    'duration_minutes', v_test.duration_minutes,
    'total_questions', v_total_questions,
    'is_resumed', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.start_test_attempt(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_test_attempt(uuid) TO authenticated, anon;


-- 5.5 save_test_answer
CREATE OR REPLACE FUNCTION public.save_test_answer(
  p_attempt_id uuid,
  p_question_id uuid,
  p_selected_option text,
  p_time_spent_seconds integer DEFAULT 0,
  p_marked_for_review boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := public.current_user_profile_id();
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

REVOKE ALL ON FUNCTION public.save_test_answer(uuid, uuid, text, integer, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_test_answer(uuid, uuid, text, integer, boolean) TO authenticated, anon;


-- 5.6 submit_test_attempt
CREATE OR REPLACE FUNCTION public.submit_test_attempt(p_attempt_id uuid, p_answers jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := public.current_user_profile_id();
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

  IF v_attempt.deadline_at IS NOT NULL AND v_now > (v_attempt.deadline_at + interval '60 seconds') THEN
    v_status := 'timed_out';
  END IF;

  SELECT * INTO v_test FROM public.mock_tests WHERE id = v_attempt.test_id;
  v_time_taken := GREATEST(1, EXTRACT(EPOCH FROM (v_now - v_attempt.created_at))::int);
  IF v_test.duration_minutes IS NOT NULL THEN
    v_time_taken := LEAST(v_time_taken, v_test.duration_minutes * 60);
  END IF;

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

    IF (v_sec_obj->>'attempted')::int > 0 THEN
      v_sec_obj := jsonb_set(
        v_sec_obj,
        '{accuracy}',
        to_jsonb(ROUND(((v_sec_obj->>'correct')::numeric / (v_sec_obj->>'attempted')::numeric) * 100, 2))
      );
    END IF;

    v_section_scores := jsonb_set(v_section_scores, ARRAY[v_sec_name], v_sec_obj);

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

REVOKE ALL ON FUNCTION public.submit_test_attempt(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_test_attempt(uuid, jsonb) TO authenticated, anon;


-- 5.7 get_attempt_questions
CREATE OR REPLACE FUNCTION public.get_attempt_questions(p_attempt_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := public.current_user_profile_id();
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

  SELECT
    id, title, duration_minutes, total_marks, default_positive_marks, default_negative_marks, exam_id,
    (SELECT count(*)::int FROM public.mock_test_questions WHERE test_id = v_attempt.test_id) AS total_questions
  INTO v_test
  FROM public.mock_tests
  WHERE id = v_attempt.test_id;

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
GRANT EXECUTE ON FUNCTION public.get_attempt_questions(uuid) TO authenticated, anon;


-- 5.8 get_attempt_percentile
CREATE OR REPLACE FUNCTION public.get_attempt_percentile(p_attempt_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := public.current_user_profile_id();
  v_attempt record;
  v_cohort_size int;
  v_rank int;
  v_below_count int;
  v_percentile numeric;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, user_id, test_id, score, status INTO v_attempt
  FROM public.test_attempts
  WHERE id = p_attempt_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Attempt not found';
  END IF;

  IF v_attempt.user_id <> v_user_id AND NOT public.is_admin(v_user_id) THEN
    RAISE EXCEPTION 'Access denied to this attempt';
  END IF;

  SELECT COUNT(*) INTO v_cohort_size
  FROM public.test_attempts
  WHERE test_id = v_attempt.test_id
    AND status IN ('submitted', 'timed_out');

  IF v_cohort_size < 20 THEN
    RETURN jsonb_build_object(
      'cohort_size', v_cohort_size,
      'percentile', null,
      'rank', null,
      'message', 'Requires a minimum cohort of 20 students for statistical percentile'
    );
  END IF;

  SELECT COUNT(*) + 1 INTO v_rank
  FROM public.test_attempts
  WHERE test_id = v_attempt.test_id
    AND status IN ('submitted', 'timed_out')
    AND score > v_attempt.score;

  SELECT COUNT(*) INTO v_below_count
  FROM public.test_attempts
  WHERE test_id = v_attempt.test_id
    AND status IN ('submitted', 'timed_out')
    AND score < v_attempt.score;

  v_percentile := ROUND(((v_below_count::numeric + 0.5) / v_cohort_size::numeric) * 100, 1);

  RETURN jsonb_build_object(
    'cohort_size', v_cohort_size,
    'rank', v_rank,
    'percentile', v_percentile
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_attempt_percentile(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_attempt_percentile(uuid) TO authenticated, anon;


-- 5.9 save_user_onboarding_profile
CREATE OR REPLACE FUNCTION public.save_user_onboarding_profile(
  p_date_of_birth date DEFAULT NULL::date,
  p_gender text DEFAULT NULL::text,
  p_exam_ids text[] DEFAULT '{}'::text[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := public.current_user_profile_id();
  v_eid text;
  v_matched uuid;
  v_resolved_uuids uuid[] := '{}';
  v_valid_exam_ids text[] := '{}';
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_date_of_birth IS NOT NULL THEN
    IF p_date_of_birth > CURRENT_DATE THEN
      RAISE EXCEPTION 'Date of birth cannot be in the future';
    END IF;

    IF p_date_of_birth < (CURRENT_DATE - INTERVAL '90 years')
       OR p_date_of_birth > (CURRENT_DATE - INTERVAL '10 years') THEN
      RAISE EXCEPTION 'Please enter a valid date of birth (age must be between 10 and 90 years)';
    END IF;
  END IF;

  IF p_gender IS NOT NULL
     AND p_gender NOT IN ('male', 'female', 'other', 'prefer_not_to_say') THEN
    RAISE EXCEPTION 'Invalid gender value';
  END IF;

  IF p_exam_ids IS NULL OR cardinality(p_exam_ids) = 0 THEN
    RAISE EXCEPTION 'At least one target exam must be selected';
  END IF;

  FOREACH v_eid IN ARRAY p_exam_ids
  LOOP
    IF v_eid IS NULL OR trim(v_eid) = '' THEN
      CONTINUE;
    END IF;

    v_matched := NULL;
    SELECT id INTO v_matched
    FROM public.exams
    WHERE id::text = v_eid OR slug = v_eid OR lower(name) = lower(v_eid)
    LIMIT 1;

    IF v_matched IS NOT NULL THEN
      v_resolved_uuids := array_append(v_resolved_uuids, v_matched);
      v_valid_exam_ids := array_append(v_valid_exam_ids, v_matched::text);
    ELSE
      v_valid_exam_ids := array_append(v_valid_exam_ids, trim(v_eid));
    END IF;
  END LOOP;

  IF cardinality(v_valid_exam_ids) = 0 THEN
    RAISE EXCEPTION 'At least one target exam must be selected';
  END IF;

  UPDATE public.profiles
  SET
    date_of_birth = COALESCE(p_date_of_birth, date_of_birth),
    gender = COALESCE(p_gender, gender),
    target_exams = v_valid_exam_ids,
    onboarding_completed = TRUE,
    updated_at = NOW()
  WHERE id = v_user_id;

  DELETE FROM public.user_exam_preferences
  WHERE user_id = v_user_id;

  IF cardinality(v_resolved_uuids) > 0 THEN
    INSERT INTO public.user_exam_preferences (user_id, exam_id)
    SELECT v_user_id, unnest(v_resolved_uuids)
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_user_id,
    'target_exams', v_valid_exam_ids,
    'onboarding_completed', true
  );
END;
$$;

REVOKE ALL ON FUNCTION public.save_user_onboarding_profile(date, text, text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_user_onboarding_profile(date, text, text[]) TO authenticated, anon;


-- ============================================================================
-- STEP 6: STUDENT RLS POLICIES
-- ============================================================================

-- profiles
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING ((id = public.current_user_profile_id()) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = public.current_user_profile_id())
  WITH CHECK (id = public.current_user_profile_id());

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = public.current_user_profile_id());

DROP POLICY IF EXISTS "Admin manage profiles" ON public.profiles;
CREATE POLICY "Admin manage profiles" ON public.profiles
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- bookmarks
DROP POLICY IF EXISTS "bookmarks_own" ON public.bookmarks;
CREATE POLICY "bookmarks_own" ON public.bookmarks
  FOR ALL TO authenticated
  USING (user_id = public.current_user_profile_id())
  WITH CHECK (user_id = public.current_user_profile_id());

DROP POLICY IF EXISTS "Admin manage bookmarks" ON public.bookmarks;
CREATE POLICY "Admin manage bookmarks" ON public.bookmarks
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- question_attempts
DROP POLICY IF EXISTS "Users can select own question_attempts" ON public.question_attempts;
CREATE POLICY "Users can select own question_attempts" ON public.question_attempts
  FOR SELECT TO authenticated
  USING ((user_id = public.current_user_profile_id()) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "Users can update own question_attempts" ON public.question_attempts;
CREATE POLICY "Users can update own question_attempts" ON public.question_attempts
  FOR UPDATE TO authenticated
  USING (user_id = public.current_user_profile_id())
  WITH CHECK (user_id = public.current_user_profile_id());

DROP POLICY IF EXISTS "Users can delete own question_attempts" ON public.question_attempts;
CREATE POLICY "Users can delete own question_attempts" ON public.question_attempts
  FOR DELETE TO authenticated
  USING ((user_id = public.current_user_profile_id()) OR public.is_admin(public.current_user_profile_id()));

-- test_attempts
DROP POLICY IF EXISTS "attempts_select_own" ON public.test_attempts;
CREATE POLICY "attempts_select_own" ON public.test_attempts
  FOR SELECT TO authenticated
  USING ((user_id = public.current_user_profile_id()) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "Admin manage test_attempts" ON public.test_attempts;
CREATE POLICY "Admin manage test_attempts" ON public.test_attempts
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- test_answers
DROP POLICY IF EXISTS "answers_select_own" ON public.test_answers;
CREATE POLICY "answers_select_own" ON public.test_answers
  FOR SELECT TO authenticated
  USING (
    (EXISTS (
      SELECT 1 FROM public.test_attempts a
      WHERE a.id = test_answers.attempt_id AND a.user_id = public.current_user_profile_id()
    ))
    OR public.is_admin(public.current_user_profile_id())
  );

DROP POLICY IF EXISTS "Admin manage test_answers" ON public.test_answers;
CREATE POLICY "Admin manage test_answers" ON public.test_answers
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- user_exam_preferences
DROP POLICY IF EXISTS "user_exam_preferences_select" ON public.user_exam_preferences;
CREATE POLICY "user_exam_preferences_select" ON public.user_exam_preferences
  FOR SELECT TO authenticated
  USING ((user_id = public.current_user_profile_id()) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "user_exam_preferences_insert" ON public.user_exam_preferences;
CREATE POLICY "user_exam_preferences_insert" ON public.user_exam_preferences
  FOR INSERT TO authenticated
  WITH CHECK (user_id = public.current_user_profile_id());

DROP POLICY IF EXISTS "user_exam_preferences_delete" ON public.user_exam_preferences;
CREATE POLICY "user_exam_preferences_delete" ON public.user_exam_preferences
  FOR DELETE TO authenticated
  USING (user_id = public.current_user_profile_id());

-- user_performance_summary
DROP POLICY IF EXISTS "summary_select_own" ON public.user_performance_summary;
CREATE POLICY "summary_select_own" ON public.user_performance_summary
  FOR SELECT TO authenticated
  USING ((user_id = public.current_user_profile_id()) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "Admin manage performance_summary" ON public.user_performance_summary;
CREATE POLICY "Admin manage performance_summary" ON public.user_performance_summary
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- question_reports
DROP POLICY IF EXISTS "reports_select_own" ON public.question_reports;
CREATE POLICY "reports_select_own" ON public.question_reports
  FOR SELECT TO authenticated
  USING ((user_id = public.current_user_profile_id()) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "reports_insert_own" ON public.question_reports;
CREATE POLICY "reports_insert_own" ON public.question_reports
  FOR INSERT TO authenticated
  WITH CHECK (user_id = public.current_user_profile_id());

DROP POLICY IF EXISTS "Admin manage question_reports" ON public.question_reports;
CREATE POLICY "Admin manage question_reports" ON public.question_reports
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- support_requests
DROP POLICY IF EXISTS "support_select_own" ON public.support_requests;
CREATE POLICY "support_select_own" ON public.support_requests
  FOR SELECT TO authenticated
  USING ((user_id = public.current_user_profile_id()) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "support_insert" ON public.support_requests;
CREATE POLICY "support_insert" ON public.support_requests
  FOR INSERT TO authenticated
  WITH CHECK ((user_id IS NULL) OR (user_id = public.current_user_profile_id()));

DROP POLICY IF EXISTS "Admin manage support_requests" ON public.support_requests;
CREATE POLICY "Admin manage support_requests" ON public.support_requests
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- daily_study_plan_tasks
DROP POLICY IF EXISTS "Users select own daily tasks" ON public.daily_study_plan_tasks;
CREATE POLICY "Users select own daily tasks" ON public.daily_study_plan_tasks
  FOR SELECT TO authenticated
  USING ((user_id = public.current_user_profile_id()) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "Users insert own daily tasks" ON public.daily_study_plan_tasks;
CREATE POLICY "Users insert own daily tasks" ON public.daily_study_plan_tasks
  FOR INSERT TO authenticated
  WITH CHECK (user_id = public.current_user_profile_id());

DROP POLICY IF EXISTS "Users update own daily tasks" ON public.daily_study_plan_tasks;
CREATE POLICY "Users update own daily tasks" ON public.daily_study_plan_tasks
  FOR UPDATE TO authenticated
  USING (user_id = public.current_user_profile_id())
  WITH CHECK (user_id = public.current_user_profile_id());

DROP POLICY IF EXISTS "Users delete own daily tasks" ON public.daily_study_plan_tasks;
CREATE POLICY "Users delete own daily tasks" ON public.daily_study_plan_tasks
  FOR DELETE TO authenticated
  USING (user_id = public.current_user_profile_id());

-- user_question_revision
DROP POLICY IF EXISTS "Users select own revision items" ON public.user_question_revision;
CREATE POLICY "Users select own revision items" ON public.user_question_revision
  FOR SELECT TO authenticated
  USING ((user_id = public.current_user_profile_id()) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "Users insert own revision items" ON public.user_question_revision;
CREATE POLICY "Users insert own revision items" ON public.user_question_revision
  FOR INSERT TO authenticated
  WITH CHECK (user_id = public.current_user_profile_id());

DROP POLICY IF EXISTS "Users update own revision items" ON public.user_question_revision;
CREATE POLICY "Users update own revision items" ON public.user_question_revision
  FOR UPDATE TO authenticated
  USING (user_id = public.current_user_profile_id())
  WITH CHECK (user_id = public.current_user_profile_id());

DROP POLICY IF EXISTS "Users delete own revision items" ON public.user_question_revision;
CREATE POLICY "Users delete own revision items" ON public.user_question_revision
  FOR DELETE TO authenticated
  USING (user_id = public.current_user_profile_id());


-- ============================================================================
-- STEP 7: PUBLIC CONTENT POLICIES (AND ADMIN MANAGE ON CONTENT TABLES)
-- ============================================================================

-- live_forms
DROP POLICY IF EXISTS "Public read live_forms" ON public.live_forms;
CREATE POLICY "Public read live_forms" ON public.live_forms
  FOR SELECT
  USING (
    ((publication_status = 'published'::text) AND (status <> 'draft'::text))
    OR ((public.current_user_profile_id() IS NOT NULL) AND public.is_admin(public.current_user_profile_id()))
  );

DROP POLICY IF EXISTS "Admin manage live_forms" ON public.live_forms;
CREATE POLICY "Admin manage live_forms" ON public.live_forms
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- questions
DROP POLICY IF EXISTS "Allow public read questions" ON public.questions;
CREATE POLICY "Allow public read questions" ON public.questions
  FOR SELECT
  USING ((status = 'published'::text) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "Admin manage questions" ON public.questions;
CREATE POLICY "Admin manage questions" ON public.questions
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- mock_tests
DROP POLICY IF EXISTS "Allow public read mock_tests" ON public.mock_tests;
CREATE POLICY "Allow public read mock_tests" ON public.mock_tests
  FOR SELECT
  USING ((status = 'published'::text) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "Admin manage mock_tests" ON public.mock_tests;
CREATE POLICY "Admin manage mock_tests" ON public.mock_tests
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- practice_sets
DROP POLICY IF EXISTS "Public read published practice_sets" ON public.practice_sets;
CREATE POLICY "Public read published practice_sets" ON public.practice_sets
  FOR SELECT
  USING ((status = 'published'::text) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "Admin manage practice_sets" ON public.practice_sets;
CREATE POLICY "Admin manage practice_sets" ON public.practice_sets
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- practice_set_questions
DROP POLICY IF EXISTS "Public read practice_set_questions" ON public.practice_set_questions;
CREATE POLICY "Public read practice_set_questions" ON public.practice_set_questions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.practice_sets ps
      WHERE ps.id = practice_set_questions.practice_set_id
        AND ((ps.status = 'published'::text) OR public.is_admin(public.current_user_profile_id()))
    )
  );

DROP POLICY IF EXISTS "Admin manage practice_set_questions" ON public.practice_set_questions;
CREATE POLICY "Admin manage practice_set_questions" ON public.practice_set_questions
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- pyq_papers
DROP POLICY IF EXISTS "Allow public read pyq_papers" ON public.pyq_papers;
CREATE POLICY "Allow public read pyq_papers" ON public.pyq_papers
  FOR SELECT
  USING (((status)::text = 'published'::text) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "Admin manage pyq_papers" ON public.pyq_papers;
CREATE POLICY "Admin manage pyq_papers" ON public.pyq_papers
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- current_affairs
DROP POLICY IF EXISTS "Allow public read current_affairs" ON public.current_affairs;
CREATE POLICY "Allow public read current_affairs" ON public.current_affairs
  FOR SELECT
  USING ((status = 'published'::text) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "Admin manage current_affairs" ON public.current_affairs;
CREATE POLICY "Admin manage current_affairs" ON public.current_affairs
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- current_affairs_days
DROP POLICY IF EXISTS "Public read published current_affairs_days" ON public.current_affairs_days;
CREATE POLICY "Public read published current_affairs_days" ON public.current_affairs_days
  FOR SELECT
  USING ((published = true) OR (status = 'published'::text) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "Admin manage current_affairs_days" ON public.current_affairs_days;
CREATE POLICY "Admin manage current_affairs_days" ON public.current_affairs_days
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- study_materials
DROP POLICY IF EXISTS "Allow public read study_materials" ON public.study_materials;
CREATE POLICY "Allow public read study_materials" ON public.study_materials
  FOR SELECT
  USING ((status = 'published'::text) OR public.is_admin(public.current_user_profile_id()));

DROP POLICY IF EXISTS "Admin manage study_materials" ON public.study_materials;
CREATE POLICY "Admin manage study_materials" ON public.study_materials
  FOR ALL TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

COMMIT;
