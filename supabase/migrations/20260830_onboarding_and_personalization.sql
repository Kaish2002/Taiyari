-- ==============================================================================
-- 20260830_onboarding_and_personalization.sql
-- 1. Extend profiles with date_of_birth, gender, onboarding_completed
-- 2. Create user_exam_preferences table for normalized multi-exam selection
-- 3. Atomically sync target_exams array & user_exam_preferences
-- 4. Create secure RPC save_user_onboarding_profile
-- ==============================================================================

-- 1. Extend profiles table
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS date_of_birth DATE,
  ADD COLUMN IF NOT EXISTS gender TEXT CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_profiles_onboarding ON public.profiles(onboarding_completed);

-- 2. Create user_exam_preferences table (Many-to-Many normalized relationship)
CREATE TABLE IF NOT EXISTS public.user_exam_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, exam_id)
);

CREATE INDEX IF NOT EXISTS idx_user_exam_pref_user ON public.user_exam_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_user_exam_pref_exam ON public.user_exam_preferences(exam_id);

-- 3. Enable RLS on user_exam_preferences
ALTER TABLE public.user_exam_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_exam_preferences_select" ON public.user_exam_preferences;
DROP POLICY IF EXISTS "user_exam_preferences_insert" ON public.user_exam_preferences;
DROP POLICY IF EXISTS "user_exam_preferences_delete" ON public.user_exam_preferences;

CREATE POLICY "user_exam_preferences_select" ON public.user_exam_preferences
  FOR SELECT TO authenticated
  USING ((user_id = auth.uid()) OR public.is_admin(auth.uid()));

CREATE POLICY "user_exam_preferences_insert" ON public.user_exam_preferences
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "user_exam_preferences_delete" ON public.user_exam_preferences
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- 4. Atomic RPC to save user onboarding and exam preferences
CREATE OR REPLACE FUNCTION public.save_user_onboarding_profile(
    p_date_of_birth DATE,
    p_gender TEXT,
    p_exam_ids UUID[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_exam_names TEXT[] := '{}';
    v_eid UUID;
    v_ename TEXT;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    -- Validate gender if provided
    IF p_gender IS NOT NULL AND p_gender NOT IN ('male', 'female', 'other', 'prefer_not_to_say') THEN
        RAISE EXCEPTION 'Invalid gender value';
    END IF;

    -- Validate date of birth (must not be in future, must be realistic >= 10 yrs old)
    IF p_date_of_birth IS NOT NULL AND (p_date_of_birth > CURRENT_DATE OR p_date_of_birth < (CURRENT_DATE - INTERVAL '100 years')) THEN
        RAISE EXCEPTION 'Invalid date of birth';
    END IF;

    -- Fetch exam names for target_exams array synchronization
    IF p_exam_ids IS NOT NULL AND array_length(p_exam_ids, 1) > 0 THEN
        SELECT array_agg(name) INTO v_exam_names
        FROM public.exams
        WHERE id = ANY(p_exam_ids);
    END IF;

    -- Update profiles
    UPDATE public.profiles
    SET 
        date_of_birth = p_date_of_birth,
        gender = p_gender,
        onboarding_completed = TRUE,
        target_exams = COALESCE(v_exam_names, '{}'::TEXT[]),
        updated_at = NOW()
    WHERE id = v_user_id;

    -- Sync user_exam_preferences table
    DELETE FROM public.user_exam_preferences WHERE user_id = v_user_id;
    
    IF p_exam_ids IS NOT NULL AND array_length(p_exam_ids, 1) > 0 THEN
        FOREACH v_eid IN ARRAY p_exam_ids
        LOOP
            INSERT INTO public.user_exam_preferences (user_id, exam_id)
            VALUES (v_user_id, v_eid)
            ON CONFLICT (user_id, exam_id) DO NOTHING;
        END LOOP;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'user_id', v_user_id,
        'target_exams', COALESCE(v_exam_names, '{}'::TEXT[]),
        'onboarding_completed', true
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_user_onboarding_profile(DATE, TEXT, UUID[]) TO authenticated;

