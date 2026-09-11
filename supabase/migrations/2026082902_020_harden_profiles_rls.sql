-- ==============================================================================
-- 20260829_020_harden_profiles_rls.sql
-- Fix P0: profiles allows self-escalation to admin
-- 1. Restrict column-level UPDATE privileges
-- 2. Add defensive trigger to prevent role privilege escalation
-- 3. Add auth.users trigger to auto-create profiles with default 'user' role
-- 4. Harden RLS policies with WITH CHECK
-- ==============================================================================

-- 1. COLUMN-LEVEL PRIVILEGES
REVOKE UPDATE ON public.profiles FROM authenticated, anon;

GRANT UPDATE (
    name,
    avatar_url,
    preferred_language,
    target_exams,
    preparation_level,
    updated_at
) ON public.profiles TO authenticated;


-- 2. DEFENSIVE ROLE ESCALATION TRIGGER
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- Only an existing admin may change a role; never via a self-update.
    IF NOT public.is_admin(auth.uid()) OR auth.uid() = OLD.id THEN
      RAISE EXCEPTION 'role cannot be modified by this user';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_self_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_self_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_escalation();


-- 3. AUTOMATIC PROFILE CREATION TRIGGER ON AUTH SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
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
    1,
    (NOW() AT TIME ZONE 'Asia/Kolkata')::date
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- 4. HARDEN PROFILES RLS POLICIES
DROP POLICY IF EXISTS "Allow all" ON public.profiles;
DROP POLICY IF EXISTS "Allow public read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Public profiles read" ON public.profiles;
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admin manage all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admin manage profiles" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;

CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING  (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Admin can manage all profiles
CREATE POLICY "Admin manage profiles" ON public.profiles
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));
