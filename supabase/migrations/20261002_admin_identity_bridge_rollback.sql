-- ============================================================================
-- Rollback Migration: 20261002_admin_identity_bridge_rollback.sql
-- Description: Rollback Phase 4E-1 back to legacy auth.users dependencies
-- NOTE: SAFETY ARTIFACT ONLY. DO NOT EXECUTE UNLESS EXPLICITLY ROLLING BACK.
-- ============================================================================

BEGIN;

-- 1. RESTORE FOREIGN KEY CONSTRAINTS TO auth.users(id)
ALTER TABLE public.admin_users
  DROP CONSTRAINT IF EXISTS admin_users_user_id_fkey;

ALTER TABLE public.admin_users
  ADD CONSTRAINT admin_users_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id)
  ON DELETE CASCADE;

ALTER TABLE public.admin_users
  DROP CONSTRAINT IF EXISTS admin_users_created_by_fkey;

ALTER TABLE public.admin_users
  ADD CONSTRAINT admin_users_created_by_fkey
  FOREIGN KEY (created_by) REFERENCES auth.users(id)
  ON DELETE SET NULL;

ALTER TABLE public.admin_activity_logs
  DROP CONSTRAINT IF EXISTS admin_activity_logs_actor_id_fkey;

ALTER TABLE public.admin_activity_logs
  ADD CONSTRAINT admin_activity_logs_actor_id_fkey
  FOREIGN KEY (actor_id) REFERENCES auth.users(id)
  ON DELETE SET NULL;

-- 2. RESTORE FUNCTION: is_super_admin (PRE-4E-1 DEFINITION)
CREATE OR REPLACE FUNCTION public.is_super_admin(check_user_id uuid DEFAULT public.current_user_profile_id())
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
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

REVOKE ALL ON FUNCTION public.is_super_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO anon, authenticated, service_role;

-- 3. RESTORE FUNCTION: log_admin_activity (PRE-4E-1 DEFINITION)
CREATE OR REPLACE FUNCTION public.log_admin_activity(
  p_action text,
  p_entity_type text,
  p_entity_id text DEFAULT NULL::text,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_actor_email TEXT;
  v_log_id UUID;
BEGIN
  -- Strict security assert: Only authenticated administrators can record activity logs
  IF v_actor_id IS NULL OR NOT public.is_admin(v_actor_id) THEN
    RAISE EXCEPTION 'Unauthorized: Only authenticated administrators can record activity logs.';
  END IF;

  SELECT email INTO v_actor_email FROM auth.users WHERE id = v_actor_id;

  INSERT INTO public.admin_activity_logs (
    actor_id,
    actor_email,
    action,
    entity_type,
    entity_id,
    metadata
  ) VALUES (
    v_actor_id,
    COALESCE(v_actor_email, 'admin'),
    p_action,
    p_entity_type,
    p_entity_id,
    p_metadata
  ) RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$;

REVOKE ALL ON FUNCTION public.log_admin_activity(text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_admin_activity(text, text, text, jsonb) TO authenticated, service_role;

-- 4. RESTORE FUNCTION: admin_clear_all_questions (PRE-4E-1 DEFINITION)
CREATE OR REPLACE FUNCTION public.admin_clear_all_questions()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller_role TEXT := current_setting('request.jwt.claim.role', true);
  v_actor_id UUID := auth.uid();
  v_questions_count INT := 0;
  v_options_count INT := 0;
  v_mock_links_count INT := 0;
  v_practice_links_count INT := 0;
  v_ca_links_count INT := 0;
  v_reports_count INT := 0;
  v_test_answers_count INT := 0;
  v_attempts_count INT := 0;
  v_revisions_count INT := 0;
  v_bookmarks_count INT := 0;
  v_result JSONB;
BEGIN
  IF v_caller_role = 'authenticated' THEN
    IF v_actor_id IS NULL OR NOT public.is_admin(v_actor_id) THEN
      RAISE EXCEPTION 'Unauthorized: Administrator privileges required to clear question bank.';
    END IF;
  END IF;

  SELECT COUNT(*) INTO v_questions_count FROM public.questions WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_options_count FROM public.question_options WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_mock_links_count FROM public.mock_test_questions WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_practice_links_count FROM public.practice_set_questions WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_ca_links_count FROM public.current_affairs_quiz_questions WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_reports_count FROM public.question_reports WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_test_answers_count FROM public.test_answers WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_attempts_count FROM public.question_attempts WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_revisions_count FROM public.user_question_revision WHERE id IS NOT NULL;
  SELECT COUNT(*) INTO v_bookmarks_count FROM public.bookmarks WHERE content_type = 'question' AND id IS NOT NULL;

  DELETE FROM public.bookmarks WHERE content_type = 'question' AND id IS NOT NULL;
  DELETE FROM public.questions WHERE id IS NOT NULL;
  DELETE FROM public.question_options WHERE id IS NOT NULL;
  DELETE FROM public.mock_test_questions WHERE id IS NOT NULL;
  DELETE FROM public.practice_set_questions WHERE id IS NOT NULL;
  DELETE FROM public.current_affairs_quiz_questions WHERE id IS NOT NULL;
  DELETE FROM public.question_reports WHERE id IS NOT NULL;
  DELETE FROM public.test_answers WHERE id IS NOT NULL;
  DELETE FROM public.question_attempts WHERE id IS NOT NULL;
  DELETE FROM public.user_question_revision WHERE id IS NOT NULL;

  IF EXISTS (SELECT 1 FROM pg_sequences WHERE schemaname = 'public' AND sequencename = 'question_admin_code_seq') THEN
    PERFORM setval('public.question_admin_code_seq', 1, false);
  END IF;

  v_result := jsonb_build_object(
    'success', true,
    'deleted_questions', v_questions_count,
    'deleted_options', v_options_count,
    'deleted_mock_links', v_mock_links_count,
    'deleted_practice_links', v_practice_links_count,
    'deleted_ca_links', v_ca_links_count,
    'deleted_reports', v_reports_count,
    'deleted_test_answers', v_test_answers_count,
    'deleted_attempts', v_attempts_count,
    'deleted_revisions', v_revisions_count,
    'deleted_bookmarks', v_bookmarks_count,
    'cleared_at', clock_timestamp()
  );

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_clear_all_questions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_clear_all_questions() TO service_role;

-- 5. RESTORE 27 RLS POLICIES TO PRE-4E-1 auth.uid() DEFINITIONS

-- Table: admin_activity_logs
DROP POLICY IF EXISTS "Admins read activity logs" ON public.admin_activity_logs;
CREATE POLICY "Admins read activity logs" ON public.admin_activity_logs
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Authenticated insert activity logs" ON public.admin_activity_logs;
CREATE POLICY "Authenticated insert activity logs" ON public.admin_activity_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: admin_permissions
DROP POLICY IF EXISTS "Admins read permissions" ON public.admin_permissions;
CREATE POLICY "Admins read permissions" ON public.admin_permissions
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Super admin manage permissions" ON public.admin_permissions;
CREATE POLICY "Super admin manage permissions" ON public.admin_permissions
  FOR ALL TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- Table: admin_role_permissions
DROP POLICY IF EXISTS "Admins read role_permissions" ON public.admin_role_permissions;
CREATE POLICY "Admins read role_permissions" ON public.admin_role_permissions
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Super admin manage role_permissions" ON public.admin_role_permissions;
CREATE POLICY "Super admin manage role_permissions" ON public.admin_role_permissions
  FOR ALL TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- Table: admin_roles
DROP POLICY IF EXISTS "Admins read roles" ON public.admin_roles;
CREATE POLICY "Admins read roles" ON public.admin_roles
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Super admin manage roles" ON public.admin_roles;
CREATE POLICY "Super admin manage roles" ON public.admin_roles
  FOR ALL TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- Table: admin_users
DROP POLICY IF EXISTS "Admins read admin_users" ON public.admin_users;
CREATE POLICY "Admins read admin_users" ON public.admin_users
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Super admin manage admin_users" ON public.admin_users;
CREATE POLICY "Super admin manage admin_users" ON public.admin_users
  FOR ALL TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS "Users read own admin_user" ON public.admin_users;
CREATE POLICY "Users read own admin_user" ON public.admin_users
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Table: content_reviews
DROP POLICY IF EXISTS "Admins insert content reviews" ON public.content_reviews;
CREATE POLICY "Admins insert content reviews" ON public.content_reviews
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins read content reviews" ON public.content_reviews;
CREATE POLICY "Admins read content reviews" ON public.content_reviews
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

-- Table: exam_admission_cutoffs
DROP POLICY IF EXISTS "Admin manage exam_admission_cutoffs" ON public.exam_admission_cutoffs;
CREATE POLICY "Admin manage exam_admission_cutoffs" ON public.exam_admission_cutoffs
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: exam_categories
DROP POLICY IF EXISTS "Admin manage exam_categories" ON public.exam_categories;
CREATE POLICY "Admin manage exam_categories" ON public.exam_categories
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: exam_guides
DROP POLICY IF EXISTS "exam_guides_admin_all" ON public.exam_guides;
CREATE POLICY "exam_guides_admin_all" ON public.exam_guides
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: exam_qualifying_cutoffs
DROP POLICY IF EXISTS "Admin manage exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs;
CREATE POLICY "Admin manage exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: exam_sections
DROP POLICY IF EXISTS "Admin manage exam_sections" ON public.exam_sections;
CREATE POLICY "Admin manage exam_sections" ON public.exam_sections
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: exam_stages
DROP POLICY IF EXISTS "Admin manage exam_stages" ON public.exam_stages;
CREATE POLICY "Admin manage exam_stages" ON public.exam_stages
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: exam_subjects
DROP POLICY IF EXISTS "Admin manage exam_subjects" ON public.exam_subjects;
CREATE POLICY "Admin manage exam_subjects" ON public.exam_subjects
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: exam_topics
DROP POLICY IF EXISTS "Admin manage exam_topics" ON public.exam_topics;
CREATE POLICY "Admin manage exam_topics" ON public.exam_topics
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: exam_updates
DROP POLICY IF EXISTS "Admin manage exam_updates" ON public.exam_updates;
CREATE POLICY "Admin manage exam_updates" ON public.exam_updates
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: exams
DROP POLICY IF EXISTS "Admin manage exams" ON public.exams;
CREATE POLICY "Admin manage exams" ON public.exams
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: home_hero_slides
DROP POLICY IF EXISTS "Admins manage hero slides" ON public.home_hero_slides;
CREATE POLICY "Admins manage hero slides" ON public.home_hero_slides
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_hero'::text))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_hero'::text));

-- Table: subjects
DROP POLICY IF EXISTS "Admin manage subjects" ON public.subjects;
CREATE POLICY "Admin manage subjects" ON public.subjects
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: topics
DROP POLICY IF EXISTS "Admin manage topics" ON public.topics;
CREATE POLICY "Admin manage topics" ON public.topics
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Table: website_settings
DROP POLICY IF EXISTS "Admins manage website_settings" ON public.website_settings;
CREATE POLICY "Admins manage website_settings" ON public.website_settings
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_settings'::text))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_settings'::text));

COMMIT;
