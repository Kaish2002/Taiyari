-- ==============================================================================
-- 20260830_fix_user_performance_and_tracking.sql
-- Real Database-Driven User Performance, Question Tracking & Study Streak
-- ==============================================================================

-- 1. PROFILES TABLE FIXES: New users start with 0 streak and NULL last_active_date
ALTER TABLE public.profiles
  ALTER COLUMN streak_count SET DEFAULT 0,
  ALTER COLUMN longest_streak SET DEFAULT 0,
  ALTER COLUMN last_active_date DROP DEFAULT;

-- 2. HANDLE_NEW_USER TRIGGER: Strictly initialize new accounts with 0 activity
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    email,
    name,
    avatar_url,
    role,
    preferred_language,
    target_exams,
    preparation_level,
    streak_count,
    longest_streak,
    last_active_date
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    'user',
    COALESCE(NEW.raw_user_meta_data->>'preferred_language', 'en'),
    ARRAY['SSC CGL']::text[],
    'intermediate',
    0,
    0,
    NULL
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- 3. TOUCH_STREAK RPC: Strictly real consecutive day calculation
CREATE OR REPLACE FUNCTION public.touch_streak()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_user_id uuid := auth.uid();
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
    -- First ever genuine qualifying activity
    v_new_streak := 1;
  ELSIF v_profile.last_active_date = v_today_ist THEN
    -- Already active today, maintain current streak (minimum 1)
    v_new_streak := GREATEST(COALESCE(v_profile.streak_count, 1), 1);
  ELSIF v_profile.last_active_date = (v_today_ist - 1) THEN
    -- Active yesterday: consecutive day streak increment
    v_new_streak := GREATEST(COALESCE(v_profile.streak_count, 0), 0) + 1;
  ELSE
    -- Missed one or more days: reset streak to 1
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

GRANT EXECUTE ON FUNCTION public.touch_streak() TO authenticated;

-- 4. QUESTION_ATTEMPTS TABLE: Real granular tracking for every answered question
CREATE TABLE IF NOT EXISTS public.question_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    selected_option CHAR(1),
    is_correct BOOLEAN NOT NULL,
    time_spent_seconds INT NOT NULL DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'practice' CHECK (source IN ('practice', 'pyq', 'mock_test', 'quiz', 'drill')),
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
    exam_id UUID REFERENCES public.exams(id) ON DELETE SET NULL,
    attempt_id UUID REFERENCES public.test_attempts(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_question_attempts_user_created ON public.question_attempts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_question_attempts_user_q ON public.question_attempts(user_id, question_id);
CREATE INDEX IF NOT EXISTS idx_question_attempts_user_subj ON public.question_attempts(user_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_question_attempts_user_topic ON public.question_attempts(user_id, topic_id);
CREATE INDEX IF NOT EXISTS idx_question_attempts_user_correct ON public.question_attempts(user_id, is_correct);

ALTER TABLE public.question_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can select own question_attempts" ON public.question_attempts;
CREATE POLICY "Users can select own question_attempts" ON public.question_attempts
    FOR SELECT TO authenticated
    USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Users can insert own question_attempts" ON public.question_attempts;
CREATE POLICY "Users can insert own question_attempts" ON public.question_attempts
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own question_attempts" ON public.question_attempts;
CREATE POLICY "Users can update own question_attempts" ON public.question_attempts
    FOR UPDATE TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own question_attempts" ON public.question_attempts;
CREATE POLICY "Users can delete own question_attempts" ON public.question_attempts
    FOR DELETE TO authenticated
    USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- 5. HARDEN TEST_ATTEMPTS & TEST_ANSWERS POLICIES
DROP POLICY IF EXISTS "attempts_update_own_in_progress" ON public.test_attempts;
DROP POLICY IF EXISTS "attempts_update_own" ON public.test_attempts;
CREATE POLICY "attempts_update_own" ON public.test_attempts
    FOR UPDATE TO authenticated
    USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
    WITH CHECK (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "answers_write_own_in_progress" ON public.test_answers;
DROP POLICY IF EXISTS "answers_insert_own" ON public.test_answers;
CREATE POLICY "answers_insert_own" ON public.test_answers
    FOR INSERT TO authenticated
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.test_attempts a
        WHERE a.id = test_answers.attempt_id AND a.user_id = auth.uid()
    ));

DROP POLICY IF EXISTS "answers_update_own_in_progress" ON public.test_answers;
DROP POLICY IF EXISTS "answers_update_own" ON public.test_answers;
CREATE POLICY "answers_update_own" ON public.test_answers
    FOR UPDATE TO authenticated
    USING (EXISTS (
        SELECT 1 FROM public.test_attempts a
        WHERE a.id = test_answers.attempt_id AND a.user_id = auth.uid()
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.test_attempts a
        WHERE a.id = test_answers.attempt_id AND a.user_id = auth.uid()
    ));

DROP POLICY IF EXISTS "answers_delete_own" ON public.test_answers;
CREATE POLICY "answers_delete_own" ON public.test_answers
    FOR DELETE TO authenticated
    USING (EXISTS (
        SELECT 1 FROM public.test_attempts a
        WHERE a.id = test_answers.attempt_id AND a.user_id = auth.uid()
    ) OR public.is_admin(auth.uid()));

-- 6. RESET INVALID SEEDED STREAKS ON EXISTING USERS WITH ZERO ATTEMPTS
UPDATE public.profiles p
SET streak_count = 0, longest_streak = 0, last_active_date = NULL
WHERE NOT EXISTS (
    SELECT 1 FROM public.test_attempts ta 
    WHERE ta.user_id = p.id AND ta.status IN ('submitted', 'timed_out')
)
AND NOT EXISTS (
    SELECT 1 FROM public.question_attempts qa 
    WHERE qa.user_id = p.id
);
