-- ==============================================================================
-- 20260901_consolidate_onboarding_rpc.sql
-- 1. Remove the two conflicting save_user_onboarding_profile overloads:
--    - (date, text, uuid[]) from 20260830 (stores exam NAMES)
--    - (date, text, text[]) from 20260831 (error-prone DOB + strict exam match)
-- 2. Replace with a single canonical (date, text, text[], text, text) RPC that:
--    - makes DOB optional (mobile onboarding does not collect it)
--    - preserves web (exam UUIDs) and mobile (exam display labels) identifiers
--    - safely writes date_of_birth, gender, target_exams, preparation_level,
--      preferred_language and onboarding_completed
--    - never weakens profiles RLS (column grants unchanged; SECURITY DEFINER,
--      auth.uid() scoped writes only)
-- ==============================================================================

-- 1. DROP OLD OVERLOADS (grants are dropped automatically with the function)
DROP FUNCTION IF EXISTS public.save_user_onboarding_profile(date, text, uuid[]);
DROP FUNCTION IF EXISTS public.save_user_onboarding_profile(date, text, text[]);

-- 2. CANONICAL ONBOARDING RPC
CREATE OR REPLACE FUNCTION public.save_user_onboarding_profile(
  p_date_of_birth date,
  p_gender text DEFAULT NULL,
  p_exam_ids text[] DEFAULT '{}',
  p_preparation_level text DEFAULT NULL,
  p_preferred_language text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_eid text;
  v_matched uuid;
  v_resolved_uuids uuid[] := '{}';
  v_valid_exam_ids text[] := '{}';
BEGIN
  -- Require authentication
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Validate Date of Birth (optional -- mobile flow does not collect it)
  IF p_date_of_birth IS NOT NULL THEN
    IF p_date_of_birth > CURRENT_DATE THEN
      RAISE EXCEPTION 'Date of birth cannot be in the future';
    END IF;
    IF p_date_of_birth < (CURRENT_DATE - INTERVAL '90 years') OR p_date_of_birth > (CURRENT_DATE - INTERVAL '10 years') THEN
      RAISE EXCEPTION 'Please enter a valid date of birth (age must be between 10 and 90 years)';
    END IF;
  END IF;

  -- Validate Gender if provided
  IF p_gender IS NOT NULL AND p_gender NOT IN ('male', 'female', 'other', 'prefer_not_to_say') THEN
    RAISE EXCEPTION 'Invalid gender value';
  END IF;

  -- Validate preparation level if provided
  IF p_preparation_level IS NOT NULL AND p_preparation_level NOT IN ('beginner', 'intermediate', 'advanced') THEN
    RAISE EXCEPTION 'Invalid preparation level value';
  END IF;

  -- Validate preferred language if provided
  IF p_preferred_language IS NOT NULL AND p_preferred_language NOT IN ('en', 'hi') THEN
    RAISE EXCEPTION 'Invalid preferred language value';
  END IF;

  -- Target exams are required
  IF p_exam_ids IS NULL OR cardinality(p_exam_ids) = 0 THEN
    RAISE EXCEPTION 'At least one target exam must be selected';
  END IF;

  -- Resolve exam identifiers (UUID, slug, or name). Unmatched values (e.g. mobile
  -- display labels) are preserved as-is so both platforms keep working.
  FOREACH v_eid IN ARRAY p_exam_ids
  LOOP
    IF v_eid IS NULL OR v_eid = '' THEN
      CONTINUE;
    END IF;

    v_matched := NULL;
    SELECT id INTO v_matched
    FROM public.exams
    WHERE id::text = v_eid OR slug = v_eid OR name = v_eid
    LIMIT 1;

    IF v_matched IS NOT NULL THEN
      v_resolved_uuids := array_append(v_resolved_uuids, v_matched);
      v_valid_exam_ids := array_append(v_valid_exam_ids, v_matched::text);
    ELSE
      v_valid_exam_ids := array_append(v_valid_exam_ids, v_eid);
    END IF;
  END LOOP;

  IF cardinality(v_valid_exam_ids) = 0 THEN
    RAISE EXCEPTION 'At least one target exam must be selected';
  END IF;

  -- Update profiles atomically; preserve existing demographic values when not provided
  UPDATE public.profiles
  SET
    date_of_birth = COALESCE(p_date_of_birth, date_of_birth),
    gender = COALESCE(p_gender, gender),
    target_exams = v_valid_exam_ids,
    onboarding_completed = TRUE,
    preparation_level = COALESCE(p_preparation_level, preparation_level),
    preferred_language = COALESCE(p_preferred_language, preferred_language),
    updated_at = NOW()
  WHERE id = v_user_id;

  -- Sync user_exam_preferences for DB-exam matches only
  DELETE FROM public.user_exam_preferences WHERE user_id = v_user_id;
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

-- 3. GRANT ON THE NEW SIGNATURE ONLY
GRANT EXECUTE ON FUNCTION public.save_user_onboarding_profile(date, text, text[], text, text) TO authenticated;