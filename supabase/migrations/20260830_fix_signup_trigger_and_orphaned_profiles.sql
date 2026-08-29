-- ==============================================================================
-- 20260830_fix_signup_trigger_and_orphaned_profiles.sql
-- Fix "Database error saving new user" by removing orphaned seed profiles,
-- adding profiles INSERT policy, and hardening handle_new_user trigger.
-- ==============================================================================

-- 1. Remove orphaned dummy profiles that do not have a matching auth.users record
DELETE FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM auth.users u WHERE u.id = p.id
);

-- 2. Add client-side INSERT policy for self profile
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

-- 3. Replace handle_new_user() with bulletproof upsert and exception protection
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_name text;
  v_avatar text;
  v_lang varchar;
BEGIN
  v_name := COALESCE(
    NEW.raw_user_meta_data->>'name',
    NEW.raw_user_meta_data->>'full_name',
    split_part(NEW.email, '@', 1)
  );

  v_avatar := COALESCE(
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.raw_user_meta_data->>'picture'
  );

  v_lang := COALESCE(NEW.raw_user_meta_data->>'preferred_language', 'en');
  IF v_lang NOT IN ('en', 'hi') THEN
    v_lang := 'en';
  END IF;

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
    last_active_date,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    v_name,
    v_avatar,
    'user',
    v_lang,
    ARRAY['SSC CGL']::text[],
    'intermediate',
    0,
    0,
    NULL,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = COALESCE(EXCLUDED.name, public.profiles.name),
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
    updated_at = NOW();

  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    BEGIN
      UPDATE public.profiles SET
        id = NEW.id,
        name = COALESCE(v_name, name),
        avatar_url = COALESCE(v_avatar, avatar_url),
        updated_at = NOW()
      WHERE email = NEW.email;
    EXCEPTION WHEN OTHERS THEN
      DELETE FROM public.profiles WHERE email = NEW.email AND id <> NEW.id;
      INSERT INTO public.profiles (
        id, email, name, avatar_url, role, preferred_language, target_exams, preparation_level, streak_count, longest_streak, last_active_date
      )
      VALUES (
        NEW.id, NEW.email, v_name, v_avatar, 'user', v_lang, ARRAY['SSC CGL']::text[], 'intermediate', 0, 0, NULL
      )
      ON CONFLICT (id) DO NOTHING;
    END;
    RETURN NEW;
  WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user exception for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;
