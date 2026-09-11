-- ==============================================================================
-- 20260904_phase3c_spaced_revision.sql
-- Phase 3C: Spaced Revision & Mistakes Engine
-- ==============================================================================

-- 1. Create user_question_revision table
CREATE TABLE IF NOT EXISTS public.user_question_revision (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  revision_level INT NOT NULL DEFAULT 0,
  next_review_at TIMESTAMPTZ NOT NULL DEFAULT (clock_timestamp() + interval '1 day'),
  last_reviewed_at TIMESTAMPTZ,
  last_result BOOLEAN,
  times_reviewed INT NOT NULL DEFAULT 0,
  times_failed INT NOT NULL DEFAULT 1,
  mastered BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT uq_user_question_revision UNIQUE (user_id, question_id)
);

-- 2. Performance indexes
CREATE INDEX IF NOT EXISTS idx_user_q_rev_user_due 
ON public.user_question_revision(user_id, next_review_at) 
WHERE mastered = false;

CREATE INDEX IF NOT EXISTS idx_user_q_rev_user_mastered 
ON public.user_question_revision(user_id, mastered);

CREATE INDEX IF NOT EXISTS idx_user_q_rev_user_failed 
ON public.user_question_revision(user_id, times_failed DESC);

-- 3. Row Level Security
ALTER TABLE public.user_question_revision ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users select own revision items" ON public.user_question_revision;
CREATE POLICY "Users select own revision items" ON public.user_question_revision
FOR SELECT TO authenticated
USING ((auth.uid() = user_id) OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Users insert own revision items" ON public.user_question_revision;
CREATE POLICY "Users insert own revision items" ON public.user_question_revision
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own revision items" ON public.user_question_revision;
CREATE POLICY "Users update own revision items" ON public.user_question_revision
FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own revision items" ON public.user_question_revision;
CREATE POLICY "Users delete own revision items" ON public.user_question_revision
FOR DELETE TO authenticated
USING (auth.uid() = user_id);

GRANT ALL ON public.user_question_revision TO authenticated;

-- 4. RPC: Authoritative Revision Attempt Submission
CREATE OR REPLACE FUNCTION public.record_question_revision_attempt(
  p_question_id UUID,
  p_selected_option TEXT,
  p_time_spent_seconds INT DEFAULT 15
)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID;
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
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- 1. Fetch authoritative question details
  SELECT correct_option, explanation, subject_id, topic_id, exam_id
  INTO v_correct_option, v_explanation, v_subject_id, v_topic_id, v_exam_id
  FROM public.questions
  WHERE id = p_question_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question not found';
  END IF;

  v_is_correct := (UPPER(TRIM(p_selected_option)) = UPPER(TRIM(v_correct_option)));

  -- 2. Insert standard question_attempt row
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

  -- 3. Update Streak and Performance Summary
  PERFORM public.touch_streak(v_user_id);
  PERFORM public.internal_refresh_user_summary(v_user_id);

  -- 4. Calculate spaced revision progression
  SELECT * INTO v_existing
  FROM public.user_question_revision
  WHERE user_id = v_user_id AND question_id = p_question_id;

  IF v_is_correct THEN
    v_new_level := COALESCE(v_existing.revision_level, 0) + 1;
    IF v_new_level >= 5 THEN
      v_mastered := true;
      v_next_review_at := clock_timestamp() + interval '90 days';
    ELSE
      -- Intervals: Level 1 -> 3 days, Level 2 -> 7 days, Level 3 -> 14 days, Level 4 -> 30 days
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
    -- Reset to level 0 (due in 1 day)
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 5. Trigger on question_attempts to automatically enqueue wrong answers from ANY source
CREATE OR REPLACE FUNCTION public.trg_enqueue_question_revision()
RETURNS TRIGGER AS $$
BEGIN
  -- Only enqueue if incorrect and NOT coming directly from the revision RPC (which already handles it)
  IF NEW.is_correct = false AND NEW.source != 'revision' AND NEW.question_id IS NOT NULL AND NEW.user_id IS NOT NULL THEN
    INSERT INTO public.user_question_revision (
      user_id,
      question_id,
      revision_level,
      next_review_at,
      times_failed,
      times_reviewed,
      mastered,
      created_at,
      updated_at
    ) VALUES (
      NEW.user_id,
      NEW.question_id,
      0,
      clock_timestamp() + interval '1 day',
      1,
      0,
      false,
      clock_timestamp(),
      clock_timestamp()
    )
    ON CONFLICT (user_id, question_id) DO UPDATE SET
      revision_level = 0,
      next_review_at = clock_timestamp() + interval '1 day',
      times_failed = public.user_question_revision.times_failed + 1,
      last_result = false,
      mastered = false,
      updated_at = clock_timestamp();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_question_attempts_revision ON public.question_attempts;
CREATE TRIGGER trg_question_attempts_revision
AFTER INSERT ON public.question_attempts
FOR EACH ROW
EXECUTE FUNCTION public.trg_enqueue_question_revision();

-- 6. Controlled One-Time Backfill of Existing Incorrect Questions
INSERT INTO public.user_question_revision (
  user_id,
  question_id,
  revision_level,
  next_review_at,
  times_failed,
  times_reviewed,
  mastered,
  created_at,
  updated_at
)
SELECT 
  qa.user_id,
  qa.question_id,
  0 as revision_level,
  clock_timestamp() as next_review_at, -- immediately due for review
  count(*) as times_failed,
  0 as times_reviewed,
  false as mastered,
  min(qa.created_at) as created_at,
  max(qa.created_at) as updated_at
FROM public.question_attempts qa
JOIN auth.users u ON u.id = qa.user_id
WHERE qa.is_correct = false AND qa.question_id IS NOT NULL AND qa.user_id IS NOT NULL
GROUP BY qa.user_id, qa.question_id
ON CONFLICT (user_id, question_id) DO NOTHING;
