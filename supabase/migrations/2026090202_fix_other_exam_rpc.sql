-- Fix save_user_onboarding_profile to permit "Other Exam" / custom exams
-- Resolves known exams to UUIDs and preserves custom exam names (e.g. GATE, CAT, REET)
CREATE OR REPLACE FUNCTION public.save_user_onboarding_profile(
  p_date_of_birth date DEFAULT NULL::date,
  p_gender text DEFAULT NULL::text,
  p_exam_ids text[] DEFAULT '{}'::text[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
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

  -- DOB is optional. Only validate if provided.
  IF p_date_of_birth IS NOT NULL THEN
    IF p_date_of_birth > CURRENT_DATE THEN
      RAISE EXCEPTION 'Date of birth cannot be in the future';
    END IF;

    IF p_date_of_birth < (CURRENT_DATE - INTERVAL '90 years')
       OR p_date_of_birth > (CURRENT_DATE - INTERVAL '10 years') THEN
      RAISE EXCEPTION 'Please enter a valid date of birth (age must be between 10 and 90 years)';
    END IF;
  END IF;

  -- Validate gender only when provided
  IF p_gender IS NOT NULL
     AND p_gender NOT IN ('male', 'female', 'other', 'prefer_not_to_say') THEN
    RAISE EXCEPTION 'Invalid gender value';
  END IF;

  -- At least one exam required
  IF p_exam_ids IS NULL OR cardinality(p_exam_ids) = 0 THEN
    RAISE EXCEPTION 'At least one target exam must be selected';
  END IF;

  -- Resolve exam identifiers (UUID, slug, or name).
  -- If matched in public.exams, link the UUID.
  -- If not matched (e.g. "GATE", "Other Exam", custom user exam), preserve the custom name!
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

  -- Save profile atomically
  UPDATE public.profiles
  SET
    date_of_birth = COALESCE(p_date_of_birth, date_of_birth),
    gender = COALESCE(p_gender, gender),
    target_exams = v_valid_exam_ids,
    onboarding_completed = TRUE,
    updated_at = NOW()
  WHERE id = v_user_id;

  -- Sync exam preferences for matched exams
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
$function$;

GRANT EXECUTE ON FUNCTION public.save_user_onboarding_profile(date, text, text[]) TO authenticated;
