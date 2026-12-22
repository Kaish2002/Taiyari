-- =============================================================================
-- Tests and practice without an account, and private result links
-- =============================================================================
-- RUN THIS BEFORE the matching app version is deployed. It only adds things.
--
-- A guest gives a name (and an email if they like) and gets a row in profiles with
-- is_guest = true, so attempts, grading and results work exactly as for a member. The
-- browser holds a random token in an httpOnly cookie; only its SHA-256 is stored.
--
--   * guest_call() runs one of the existing student functions as that guest. It sets the
--     same session claim a login sets, for this one request only. Guests have a
--     clerk_user_id that starts with "guest_"; Clerk ids start with "user_", so a login
--     can never be a guest or the other way round.
--   * The email is kept apart from profiles.email: it is not verified, so it must never
--     link anyone to an account or to old results.
--   * test_attempts.share_key makes a private link to one result.
--   * claim_guest() moves everything a guest did to the account they create.
--
-- All functions here are for the server only (service_role).
-- Safe to re-run.
-- =============================================================================

-- Accounts come from Clerk and are not in auth.users. Older databases still tie the two.
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_guest BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.guest_sessions (
  profile_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.guest_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.guest_sessions FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.guest_sessions TO service_role;

ALTER TABLE public.test_attempts ADD COLUMN IF NOT EXISTS share_key UUID NOT NULL DEFAULT gen_random_uuid();
CREATE UNIQUE INDEX IF NOT EXISTS idx_test_attempts_share_key ON public.test_attempts(share_key);

-- 1. START --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guest_create(p_token_hash TEXT, p_name TEXT, p_email TEXT DEFAULT NULL)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_id UUID := gen_random_uuid();
BEGIN
  INSERT INTO public.profiles (id, clerk_user_id, name, role, is_guest, onboarding_completed)
  VALUES (v_id, 'guest_' || v_id, p_name, 'user', true, true);
  INSERT INTO public.guest_sessions (profile_id, token_hash, email)
  VALUES (v_id, p_token_hash, NULLIF(btrim(p_email), ''));
  RETURN v_id;
END;
$$;

-- 2. RESULT -------------------------------------------------------------------
-- The result of a finished attempt, for the profile the request currently acts as.
CREATE OR REPLACE FUNCTION public.internal_attempt_result(p_attempt_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  -- Refuses attempts of other people and attempts that are still running
  v_insights JSONB := public.get_attempt_result_insights(p_attempt_id);
BEGIN
  RETURN (
    SELECT jsonb_build_object(
      'insights', v_insights,
      'attempt', jsonb_build_object(
        'id', a.id, 'test_id', a.test_id, 'score', a.score, 'status', a.status,
        'time_taken_seconds', a.time_taken_seconds, 'submitted_at', a.submitted_at,
        'share_key', a.share_key
      )
    )
    FROM public.test_attempts a WHERE a.id = p_attempt_id
  );
END;
$$;

-- 3. ACT AS A GUEST ---------------------------------------------------------------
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
  END;
END;
$$;

-- 4. PRIVATE RESULT LINK --------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.shared_attempt_result(p_share_key UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_attempt_id UUID;
  v_sub TEXT;
BEGIN
  SELECT a.id, COALESCE(p.clerk_user_id, p.id::text) INTO v_attempt_id, v_sub
  FROM public.test_attempts a
  JOIN public.profiles p ON p.id = a.user_id
  WHERE a.share_key = p_share_key;
  IF v_attempt_id IS NULL THEN
    RAISE EXCEPTION 'Attempt not found';
  END IF;
  PERFORM set_config('request.jwt.claim.sub', v_sub, true);
  RETURN public.internal_attempt_result(v_attempt_id);
END;
$$;

-- 5. GUEST CREATES AN ACCOUNT ------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_guest(p_token_hash TEXT, p_profile_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_guest UUID;
BEGIN
  SELECT g.profile_id INTO v_guest
  FROM public.guest_sessions g
  JOIN public.profiles p ON p.id = g.profile_id AND p.is_guest
  WHERE g.token_hash = p_token_hash
  FOR UPDATE OF g;
  IF v_guest IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_profile_id AND NOT is_guest) THEN
    RETURN false;
  END IF;

  UPDATE public.test_attempts SET user_id = p_profile_id WHERE user_id = v_guest;
  UPDATE public.question_attempts SET user_id = p_profile_id WHERE user_id = v_guest;
  UPDATE public.practice_set_attempts SET user_id = p_profile_id WHERE user_id = v_guest;
  UPDATE public.question_reports SET user_id = p_profile_id WHERE user_id = v_guest;
  -- The account keeps its own revision plan for questions that are in both
  UPDATE public.user_question_revision r SET user_id = p_profile_id
  WHERE r.user_id = v_guest
    AND NOT EXISTS (
      SELECT 1 FROM public.user_question_revision o
      WHERE o.user_id = p_profile_id AND o.question_id = r.question_id
    );
  DELETE FROM public.user_question_revision WHERE user_id = v_guest;

  PERFORM public.internal_refresh_user_summary(p_profile_id);
  DELETE FROM public.profiles WHERE id = v_guest;
  RETURN true;
END;
$$;

DO $$
DECLARE
  f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'guest_create(text, text, text)', 'internal_attempt_result(uuid)', 'guest_call(text, text, jsonb)',
    'shared_attempt_result(uuid)', 'claim_guest(text, uuid)'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO service_role', f);
  END LOOP;
END $$;

-- Practice pages leave out questions made for a mock test. They filter on this column as the
-- visitor, and the column list of 20260912 may have dropped its grant.
GRANT SELECT (origin_type) ON public.questions TO anon, authenticated;

-- 6. ANSWERS FOR ADMIN PAGES ------------------------------------------------------
-- Admin pages run in the browser. Once the answer columns are closed (next migration)
-- they read them here. Returns { question id: { correct_option, explanation, ... } }.
CREATE OR REPLACE FUNCTION public.admin_get_question_answers(p_ids UUID[])
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin(public.current_user_profile_id()) THEN
    RAISE EXCEPTION 'Unauthorized: admin privileges required.' USING ERRCODE = '42501';
  END IF;
  RETURN COALESCE((
    SELECT jsonb_object_agg(q.id, jsonb_build_object(
      'correct_option', q.correct_option,
      'explanation', q.explanation,
      'explanation_hi', q.explanation_hi,
      'explanation_image_path', q.explanation_image_path
    ))
    FROM public.questions q WHERE q.id = ANY(p_ids)
  ), '{}'::jsonb);
END;
$$;
REVOKE ALL ON FUNCTION public.admin_get_question_answers(UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_question_answers(UUID[]) TO authenticated, service_role;
