-- ==============================================================================
-- 20260909_urgent_security_fix_rls_hardening.sql
-- URGENT SECURITY FIX: Supabase RLS Enforcement & Public Schema Hardening
-- Resolves: rls_disabled_in_public on public.current_affairs_days
-- Purges: Legacy open-write policies ('Allow write for all on ...')
-- Hardens: User private tables, support requests PII, function search_paths & triggers
-- Idempotent and safe to run on existing databases without data loss.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. HARDEN CORE SECURITY & AUTHORIZATION HELPER FUNCTIONS
-- ------------------------------------------------------------------------------

-- Ensure is_admin() is robust, STABLE, SECURITY DEFINER with fixed search_path
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF check_user_id IS NULL THEN
    RETURN false;
  END IF;

  -- 1. Super admin email check
  IF EXISTS (
    SELECT 1 FROM auth.users 
    WHERE id = check_user_id AND LOWER(email) = 'kaishmd2002@gmail.com'
  ) THEN
    RETURN true;
  END IF;

  -- 2. Admin users RBAC check (if admin_users table exists)
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'admin_users'
  ) THEN
    IF EXISTS (
      SELECT 1 FROM public.admin_users
      WHERE user_id = check_user_id AND status = 'active'
    ) THEN
      RETURN true;
    END IF;
  END IF;

  -- 3. Profiles role check
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = check_user_id AND role = 'admin'
  );
END;
$$;

-- Fix mutable search_path on trigger and utility functions
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.auto_confirm_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.email_confirmed_at IS NULL THEN
    NEW.email_confirmed_at := now();
  END IF;
  RETURN NEW;
END;
$$;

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
    role
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    'student'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_user_role(target_user_id uuid, target_role text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can change user roles.';
  END IF;
  IF target_role NOT IN ('user', 'student', 'admin', 'faculty') THEN
    RAISE EXCEPTION 'Invalid role: %', target_role;
  END IF;
  UPDATE public.profiles SET role = target_role, updated_at = now() WHERE id = target_user_id;
END;
$$;

-- Defensive role escalation trigger
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF NOT public.is_admin(auth.uid()) OR auth.uid() = OLD.id THEN
      RAISE EXCEPTION 'Role cannot be modified by this user';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_self_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_self_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_escalation();

-- Revoke execute on trigger and sensitive admin functions from anon/public
REVOKE EXECUTE ON FUNCTION public.auto_confirm_new_user() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_updated_at() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_role_self_escalation() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_user_role(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_user_role(uuid, text) TO authenticated;

-- Revoke execute from public and anon on is_admin
REVOKE EXECUTE ON FUNCTION public.is_admin(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;

-- Revoke execute from public and anon on onboarding profile save
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc WHERE proname = 'save_user_onboarding_profile'
  ) THEN
    REVOKE EXECUTE ON FUNCTION public.save_user_onboarding_profile(date, text, text[], text, text) FROM public, anon;
    GRANT EXECUTE ON FUNCTION public.save_user_onboarding_profile(date, text, text[], text, text) TO authenticated;
  END IF;
END $$;

-- Fix mutable search_path and make match_knowledge_candidates SECURITY INVOKER
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc WHERE proname = 'match_knowledge_candidates'
  ) THEN
    ALTER FUNCTION public.match_knowledge_candidates(vector, text, integer, text, text, boolean) SET search_path = public, extensions, pg_temp;
    ALTER FUNCTION public.match_knowledge_candidates(vector, text, integer, text, text, boolean) SECURITY INVOKER;
  END IF;
END $$;

-- Ensure support_requests schema has user_id, query_type, and admin_notes
ALTER TABLE IF EXISTS public.support_requests 
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS query_type TEXT DEFAULT 'other',
  ADD COLUMN IF NOT EXISTS admin_notes TEXT;


-- ------------------------------------------------------------------------------
-- 2. ENABLE ROW LEVEL SECURITY ON ALL PUBLIC SCHEMA TABLES
-- ------------------------------------------------------------------------------

-- Fix P0: Supabase notification trigger table
ALTER TABLE IF EXISTS public.current_affairs_days ENABLE ROW LEVEL SECURITY;

-- Enable RLS defensively on all other tables in public schema
ALTER TABLE IF EXISTS public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.pyqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.deadlines ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.links ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.support_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.exam_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.mock_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.mock_test_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.test_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.test_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.current_affairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.study_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.pyq_papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.current_affairs_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.current_affairs_quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.current_affairs_quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_performance_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.question_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.exam_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.live_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.exam_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.exam_qualifying_cutoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.exam_admission_cutoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.practice_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.practice_set_questions ENABLE ROW LEVEL SECURITY;


-- ------------------------------------------------------------------------------
-- 3. PURGE LEGACY OPEN-WRITE & OVERLY PERMISSIVE POLICIES
-- ------------------------------------------------------------------------------

-- Purge any policy named "Allow write for all on <tbl>" or "Allow all..."
DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN 
    SELECT schemaname, tablename, policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND (
        policyname LIKE 'Allow write for all on %' 
        OR policyname LIKE 'Allow all actions for authenticated users on %'
        OR policyname = 'Allow all'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;


-- ------------------------------------------------------------------------------
-- 4. CURRENT_AFFAIRS_DAYS RLS POLICIES (Fixes Supabase Error)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read published current_affairs_days" ON public.current_affairs_days;
DROP POLICY IF EXISTS "Allow public read current_affairs_days" ON public.current_affairs_days;
DROP POLICY IF EXISTS "Admin manage current_affairs_days" ON public.current_affairs_days;

-- Public read access: Anyone (anon + authenticated) can view published daily digests
CREATE POLICY "Public read published current_affairs_days" ON public.current_affairs_days
  FOR SELECT TO anon, authenticated
  USING (
    published = true 
    OR status = 'published'
  );

-- Admin manage access: Only verified admins can insert, update, or delete
CREATE POLICY "Admin manage current_affairs_days" ON public.current_affairs_days
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));


-- ------------------------------------------------------------------------------
-- 5. PUBLIC CONTENT TABLES (Read published for all; Write for Admin only)
-- ------------------------------------------------------------------------------

-- 5.1 QUESTIONS & OPTIONS
DROP POLICY IF EXISTS "Admin manage questions" ON public.questions;
DROP POLICY IF EXISTS "Public read questions" ON public.questions;
DROP POLICY IF EXISTS "Allow public read questions" ON public.questions;

CREATE POLICY "Public read questions" ON public.questions
  FOR SELECT TO anon, authenticated
  USING (status = 'published');

CREATE POLICY "Admin manage questions" ON public.questions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage question_options" ON public.question_options;
DROP POLICY IF EXISTS "Public read question_options" ON public.question_options;
DROP POLICY IF EXISTS "Allow public read question_options" ON public.question_options;

CREATE POLICY "Public read question_options" ON public.question_options
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage question_options" ON public.question_options
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 5.2 MOCK TESTS & TEST QUESTIONS
DROP POLICY IF EXISTS "Admin manage mock_tests" ON public.mock_tests;
DROP POLICY IF EXISTS "Public read mock_tests" ON public.mock_tests;
DROP POLICY IF EXISTS "Allow public read mock_tests" ON public.mock_tests;

CREATE POLICY "Public read mock_tests" ON public.mock_tests
  FOR SELECT TO anon, authenticated
  USING (status = 'published');

CREATE POLICY "Admin manage mock_tests" ON public.mock_tests
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage mock_test_questions" ON public.mock_test_questions;
DROP POLICY IF EXISTS "Public read mock_test_questions" ON public.mock_test_questions;
DROP POLICY IF EXISTS "Allow public read mock_test_questions" ON public.mock_test_questions;

CREATE POLICY "Public read mock_test_questions" ON public.mock_test_questions
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage mock_test_questions" ON public.mock_test_questions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 5.3 PRACTICE SETS & QUESTIONS
DROP POLICY IF EXISTS "Admin manage practice_sets" ON public.practice_sets;
DROP POLICY IF EXISTS "Public read published practice_sets" ON public.practice_sets;
DROP POLICY IF EXISTS "Allow public read practice_sets" ON public.practice_sets;

CREATE POLICY "Public read published practice_sets" ON public.practice_sets
  FOR SELECT TO anon, authenticated
  USING (status = 'published');

CREATE POLICY "Admin manage practice_sets" ON public.practice_sets
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage practice_set_questions" ON public.practice_set_questions;
DROP POLICY IF EXISTS "Public read practice_set_questions" ON public.practice_set_questions;
DROP POLICY IF EXISTS "Allow public read practice_set_questions" ON public.practice_set_questions;

CREATE POLICY "Public read practice_set_questions" ON public.practice_set_questions
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.practice_sets ps 
      WHERE ps.id = practice_set_questions.practice_set_id 
        AND ps.status = 'published'
    )
  );

CREATE POLICY "Admin manage practice_set_questions" ON public.practice_set_questions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 5.4 CURRENT AFFAIRS & QUIZZES
DROP POLICY IF EXISTS "Admin manage current_affairs" ON public.current_affairs;
DROP POLICY IF EXISTS "Public read current_affairs" ON public.current_affairs;
DROP POLICY IF EXISTS "Allow public read current_affairs" ON public.current_affairs;

CREATE POLICY "Public read current_affairs" ON public.current_affairs
  FOR SELECT TO anon, authenticated
  USING (status = 'published');

CREATE POLICY "Admin manage current_affairs" ON public.current_affairs
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage ca_categories" ON public.current_affairs_categories;
DROP POLICY IF EXISTS "Public read current_affairs_categories" ON public.current_affairs_categories;
DROP POLICY IF EXISTS "Allow public read current_affairs_categories" ON public.current_affairs_categories;

CREATE POLICY "Public read current_affairs_categories" ON public.current_affairs_categories
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage ca_categories" ON public.current_affairs_categories
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage ca_quizzes" ON public.current_affairs_quizzes;
DROP POLICY IF EXISTS "Public read current_affairs_quizzes" ON public.current_affairs_quizzes;
DROP POLICY IF EXISTS "Allow public read current_affairs_quizzes" ON public.current_affairs_quizzes;

CREATE POLICY "Public read current_affairs_quizzes" ON public.current_affairs_quizzes
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage ca_quizzes" ON public.current_affairs_quizzes
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage ca_quiz_questions" ON public.current_affairs_quiz_questions;
DROP POLICY IF EXISTS "Public read current_affairs_quiz_questions" ON public.current_affairs_quiz_questions;
DROP POLICY IF EXISTS "Allow public read current_affairs_quiz_questions" ON public.current_affairs_quiz_questions;

CREATE POLICY "Public read current_affairs_quiz_questions" ON public.current_affairs_quiz_questions
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage ca_quiz_questions" ON public.current_affairs_quiz_questions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 5.5 TAXONOMY & METADATA (exam_categories, exams, subjects, topics, exam_subjects)
DROP POLICY IF EXISTS "Admin manage exam_categories" ON public.exam_categories;
DROP POLICY IF EXISTS "Public read exam_categories" ON public.exam_categories;
DROP POLICY IF EXISTS "Allow public read exam_categories" ON public.exam_categories;

CREATE POLICY "Public read exam_categories" ON public.exam_categories
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage exam_categories" ON public.exam_categories
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage exams" ON public.exams;
DROP POLICY IF EXISTS "Public read exams" ON public.exams;
DROP POLICY IF EXISTS "Allow public read exams" ON public.exams;

CREATE POLICY "Public read exams" ON public.exams
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage exams" ON public.exams
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage subjects" ON public.subjects;
DROP POLICY IF EXISTS "Public read subjects" ON public.subjects;
DROP POLICY IF EXISTS "Allow public read subjects" ON public.subjects;

CREATE POLICY "Public read subjects" ON public.subjects
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage subjects" ON public.subjects
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage topics" ON public.topics;
DROP POLICY IF EXISTS "Public read topics" ON public.topics;
DROP POLICY IF EXISTS "Allow public read topics" ON public.topics;

CREATE POLICY "Public read topics" ON public.topics
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage topics" ON public.topics
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage exam_subjects" ON public.exam_subjects;
DROP POLICY IF EXISTS "Public read exam_subjects" ON public.exam_subjects;
DROP POLICY IF EXISTS "Allow public read exam_subjects" ON public.exam_subjects;

CREATE POLICY "Public read exam_subjects" ON public.exam_subjects
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage exam_subjects" ON public.exam_subjects
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 5.6 AUXILIARY CONTENT (pyq_papers, study_materials, live_forms, exam_updates, cutoffs, notices)
DROP POLICY IF EXISTS "Admin manage pyq_papers" ON public.pyq_papers;
DROP POLICY IF EXISTS "Public read pyq_papers" ON public.pyq_papers;
DROP POLICY IF EXISTS "Allow public read pyq_papers" ON public.pyq_papers;

CREATE POLICY "Public read pyq_papers" ON public.pyq_papers
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage pyq_papers" ON public.pyq_papers
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage study_materials" ON public.study_materials;
DROP POLICY IF EXISTS "Public read study_materials" ON public.study_materials;
DROP POLICY IF EXISTS "Allow public read study_materials" ON public.study_materials;

CREATE POLICY "Public read study_materials" ON public.study_materials
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage study_materials" ON public.study_materials
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage live_forms" ON public.live_forms;
DROP POLICY IF EXISTS "Public read live_forms" ON public.live_forms;
DROP POLICY IF EXISTS "Allow public read live_forms" ON public.live_forms;

CREATE POLICY "Public read live_forms" ON public.live_forms
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage live_forms" ON public.live_forms
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage exam_updates" ON public.exam_updates;
DROP POLICY IF EXISTS "Public read exam_updates" ON public.exam_updates;
DROP POLICY IF EXISTS "Allow public read exam_updates" ON public.exam_updates;

CREATE POLICY "Public read exam_updates" ON public.exam_updates
  FOR SELECT TO anon, authenticated
  USING (status = 'published');

CREATE POLICY "Admin manage exam_updates" ON public.exam_updates
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs;
DROP POLICY IF EXISTS "Public read exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs;
DROP POLICY IF EXISTS "Allow public read exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs;

CREATE POLICY "Public read exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage exam_admission_cutoffs" ON public.exam_admission_cutoffs;
DROP POLICY IF EXISTS "Public read exam_admission_cutoffs" ON public.exam_admission_cutoffs;
DROP POLICY IF EXISTS "Allow public read exam_admission_cutoffs" ON public.exam_admission_cutoffs;

CREATE POLICY "Public read exam_admission_cutoffs" ON public.exam_admission_cutoffs
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admin manage exam_admission_cutoffs" ON public.exam_admission_cutoffs
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin write notifications" ON public.notifications;
DROP POLICY IF EXISTS "Admin manage notifications" ON public.notifications;
DROP POLICY IF EXISTS "Public read notifications" ON public.notifications;

CREATE POLICY "Public read notifications" ON public.notifications
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "Admin manage notifications" ON public.notifications
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));


-- ------------------------------------------------------------------------------
-- 6. USER PRIVATE DATA TABLES (Strict Least-Privilege & Own-Row Only)
-- ------------------------------------------------------------------------------

-- 6.1 PROFILES
DROP POLICY IF EXISTS "Public can view basic profiles" ON public.profiles;
DROP POLICY IF EXISTS "Public profiles read" ON public.profiles;
DROP POLICY IF EXISTS "Allow public read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "Admin manage profiles" ON public.profiles;

CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING ((auth.uid() = id) OR public.is_admin(auth.uid()));

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admin manage profiles" ON public.profiles
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 6.2 TEST_ATTEMPTS
DROP POLICY IF EXISTS "Users read own test_attempts" ON public.test_attempts;
DROP POLICY IF EXISTS "Users insert own test_attempts" ON public.test_attempts;
DROP POLICY IF EXISTS "Users update own test_attempts" ON public.test_attempts;
DROP POLICY IF EXISTS "attempts_select_own" ON public.test_attempts;
DROP POLICY IF EXISTS "attempts_insert_own" ON public.test_attempts;
DROP POLICY IF EXISTS "attempts_update_own_in_progress" ON public.test_attempts;
DROP POLICY IF EXISTS "Admin manage test_attempts" ON public.test_attempts;

CREATE POLICY "attempts_select_own" ON public.test_attempts
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "attempts_insert_own" ON public.test_attempts
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "attempts_update_own_in_progress" ON public.test_attempts
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND status = 'in_progress')
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin manage test_attempts" ON public.test_attempts
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 6.3 TEST_ANSWERS (Scoped through parent test_attempts)
DROP POLICY IF EXISTS "Users manage test_answers" ON public.test_answers;
DROP POLICY IF EXISTS "answers_select_own" ON public.test_answers;
DROP POLICY IF EXISTS "answers_write_own_in_progress" ON public.test_answers;
DROP POLICY IF EXISTS "answers_update_own_in_progress" ON public.test_answers;
DROP POLICY IF EXISTS "Admin manage test_answers" ON public.test_answers;

CREATE POLICY "answers_select_own" ON public.test_answers
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.test_attempts a
      WHERE a.id = test_answers.attempt_id AND a.user_id = auth.uid()
    ) OR public.is_admin(auth.uid())
  );

CREATE POLICY "answers_write_own_in_progress" ON public.test_answers
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.test_attempts a
      WHERE a.id = test_answers.attempt_id
        AND a.user_id = auth.uid()
        AND a.status = 'in_progress'
    )
  );

CREATE POLICY "answers_update_own_in_progress" ON public.test_answers
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.test_attempts a
      WHERE a.id = test_answers.attempt_id
        AND a.user_id = auth.uid()
        AND a.status = 'in_progress'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.test_attempts a
      WHERE a.id = test_answers.attempt_id AND a.user_id = auth.uid()
    )
  );

CREATE POLICY "Admin manage test_answers" ON public.test_answers
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 6.4 BOOKMARKS
DROP POLICY IF EXISTS "Users manage bookmarks" ON public.bookmarks;
DROP POLICY IF EXISTS "bookmarks_own" ON public.bookmarks;
DROP POLICY IF EXISTS "Admin manage bookmarks" ON public.bookmarks;

CREATE POLICY "bookmarks_own" ON public.bookmarks
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin manage bookmarks" ON public.bookmarks
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 6.5 USER_PERFORMANCE_SUMMARY
DROP POLICY IF EXISTS "Users read own performance_summary" ON public.user_performance_summary;
DROP POLICY IF EXISTS "summary_select_own" ON public.user_performance_summary;
DROP POLICY IF EXISTS "Admin manage performance_summary" ON public.user_performance_summary;

CREATE POLICY "summary_select_own" ON public.user_performance_summary
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Admin manage performance_summary" ON public.user_performance_summary
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 6.6 SUPPORT_REQUESTS (Fix PII leak - NO anon read)
DROP POLICY IF EXISTS "Allow public read support_requests" ON public.support_requests;
DROP POLICY IF EXISTS "Users read own support_requests" ON public.support_requests;
DROP POLICY IF EXISTS "Users insert support_requests" ON public.support_requests;
DROP POLICY IF EXISTS "anon_and_auth_insert" ON public.support_requests;
DROP POLICY IF EXISTS "support_select_own" ON public.support_requests;
DROP POLICY IF EXISTS "support_insert" ON public.support_requests;
DROP POLICY IF EXISTS "Admin manage support_requests" ON public.support_requests;

-- Authenticated user can read only their own tickets; admin can read all
CREATE POLICY "support_select_own" ON public.support_requests
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- Anon and authenticated users can insert tickets (user_id must match if logged in)
CREATE POLICY "support_insert" ON public.support_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (user_id IS NULL OR auth.uid() = user_id);

-- Only admins can manage (update/delete) support requests
CREATE POLICY "Admin manage support_requests" ON public.support_requests
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 6.7 QUESTION_REPORTS
DROP POLICY IF EXISTS "Users manage own question_reports" ON public.question_reports;
DROP POLICY IF EXISTS "reports_select_own" ON public.question_reports;
DROP POLICY IF EXISTS "reports_insert_own" ON public.question_reports;
DROP POLICY IF EXISTS "Admin manage question_reports" ON public.question_reports;

CREATE POLICY "reports_select_own" ON public.question_reports
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "reports_insert_own" ON public.question_reports
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin manage question_reports" ON public.question_reports
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 6.8 DEADLINES & CHAT_MESSAGES
DROP POLICY IF EXISTS "Users manage own deadlines" ON public.deadlines;
DROP POLICY IF EXISTS "deadlines_own" ON public.deadlines;
CREATE POLICY "deadlines_own" ON public.deadlines
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own chat_messages" ON public.chat_messages;
DROP POLICY IF EXISTS "chat_messages_own" ON public.chat_messages;
CREATE POLICY "chat_messages_own" ON public.chat_messages
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 7. REFRESH SCHEMA CACHE
-- ------------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
