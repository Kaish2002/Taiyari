-- ==============================================================================
-- 20260829_060_storage_and_bookmarks_hardening.sql
-- 1. Private storage bucket for documents + signed URL policies
-- 2. Storage write policies for public-assets
-- 3. Bookmarks content_type check constraint to include 'live_form'
-- 4. Question options option_key check constraint to support 'E'
-- 5. Hardening public.is_admin() search_path
-- ==============================================================================

-- 1. MAKE DOCUMENTS BUCKET PRIVATE
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO UPDATE SET public = false;

INSERT INTO storage.buckets (id, name, public)
VALUES ('public-assets', 'public-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "documents_read_authenticated" ON storage.objects;
CREATE POLICY "documents_read_authenticated" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'documents');


-- 2. ADD STORAGE POLICIES FOR PUBLIC-ASSETS
DROP POLICY IF EXISTS "Admin insert public-assets" ON storage.objects;
DROP POLICY IF EXISTS "Admin update public-assets" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete public-assets" ON storage.objects;

CREATE POLICY "Admin insert public-assets" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'public-assets' AND public.is_admin(auth.uid()));

CREATE POLICY "Admin update public-assets" ON storage.objects
  FOR UPDATE TO authenticated
  USING      (bucket_id = 'public-assets' AND public.is_admin(auth.uid()))
  WITH CHECK (bucket_id = 'public-assets' AND public.is_admin(auth.uid()));

CREATE POLICY "Admin delete public-assets" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'public-assets' AND public.is_admin(auth.uid()));


-- 3. BOOKMARKS CONTENT TYPE CONSTRAINT (Add live_form)
ALTER TABLE public.bookmarks DROP CONSTRAINT IF EXISTS bookmarks_content_type_check;
ALTER TABLE public.bookmarks ADD CONSTRAINT bookmarks_content_type_check
  CHECK (content_type IN ('question', 'pyq_paper', 'current_affairs', 'study_material', 'live_form'));


-- 4. QUESTION OPTIONS OPTION KEY CONSTRAINT (Support A-E)
ALTER TABLE public.question_options DROP CONSTRAINT IF EXISTS question_options_option_key_check;
ALTER TABLE public.question_options ADD CONSTRAINT question_options_option_key_check
  CHECK (option_key IN ('A', 'B', 'C', 'D', 'E'));


-- 5. HARDEN is_admin() SEARCH PATH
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
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = check_user_id AND role = 'admin'
  );
END;
$$;


-- 6. PURGE LEGACY OPEN WRITE POLICIES ON CORE CONTENT TABLES
DROP POLICY IF EXISTS "Allow all" ON public.questions;
DROP POLICY IF EXISTS "Allow write for all on questions" ON public.questions;
DROP POLICY IF EXISTS "Admin manage questions" ON public.questions;
CREATE POLICY "Admin manage questions" ON public.questions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.question_options;
DROP POLICY IF EXISTS "Allow write for all on question_options" ON public.question_options;
DROP POLICY IF EXISTS "Admin manage question_options" ON public.question_options;
CREATE POLICY "Admin manage question_options" ON public.question_options
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.mock_tests;
DROP POLICY IF EXISTS "Allow write for all on mock_tests" ON public.mock_tests;
DROP POLICY IF EXISTS "Admin manage mock_tests" ON public.mock_tests;
CREATE POLICY "Admin manage mock_tests" ON public.mock_tests
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.mock_test_questions;
DROP POLICY IF EXISTS "Allow write for all on mock_test_questions" ON public.mock_test_questions;
DROP POLICY IF EXISTS "Admin manage mock_test_questions" ON public.mock_test_questions;
CREATE POLICY "Admin manage mock_test_questions" ON public.mock_test_questions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.study_materials;
DROP POLICY IF EXISTS "Allow write for all on study_materials" ON public.study_materials;
DROP POLICY IF EXISTS "Admin manage study_materials" ON public.study_materials;
CREATE POLICY "Admin manage study_materials" ON public.study_materials
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.current_affairs;
DROP POLICY IF EXISTS "Allow write for all on current_affairs" ON public.current_affairs;
DROP POLICY IF EXISTS "Admin manage current_affairs" ON public.current_affairs;
CREATE POLICY "Admin manage current_affairs" ON public.current_affairs
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.pyq_papers;
DROP POLICY IF EXISTS "Allow write for all on pyq_papers" ON public.pyq_papers;
DROP POLICY IF EXISTS "Admin manage pyq_papers" ON public.pyq_papers;
CREATE POLICY "Admin manage pyq_papers" ON public.pyq_papers
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.live_forms;
DROP POLICY IF EXISTS "Allow write for all on live_forms" ON public.live_forms;
DROP POLICY IF EXISTS "Admin manage live_forms" ON public.live_forms;
CREATE POLICY "Admin manage live_forms" ON public.live_forms
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 7. PURGE LEGACY OPEN WRITE POLICIES ON AUXILIARY METADATA & EXAM TABLES
DROP POLICY IF EXISTS "Allow all" ON public.current_affairs_categories;
DROP POLICY IF EXISTS "Allow write for all on current_affairs_categories" ON public.current_affairs_categories;
DROP POLICY IF EXISTS "Admin manage current_affairs_categories" ON public.current_affairs_categories;
CREATE POLICY "Admin manage current_affairs_categories" ON public.current_affairs_categories
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.current_affairs_quizzes;
DROP POLICY IF EXISTS "Allow write for all on current_affairs_quizzes" ON public.current_affairs_quizzes;
DROP POLICY IF EXISTS "Admin manage current_affairs_quizzes" ON public.current_affairs_quizzes;
CREATE POLICY "Admin manage current_affairs_quizzes" ON public.current_affairs_quizzes
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.current_affairs_quiz_questions;
DROP POLICY IF EXISTS "Allow write for all on current_affairs_quiz_questions" ON public.current_affairs_quiz_questions;
DROP POLICY IF EXISTS "Admin manage current_affairs_quiz_questions" ON public.current_affairs_quiz_questions;
CREATE POLICY "Admin manage current_affairs_quiz_questions" ON public.current_affairs_quiz_questions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.exam_admission_cutoffs;
DROP POLICY IF EXISTS "Allow write for all on exam_admission_cutoffs" ON public.exam_admission_cutoffs;
DROP POLICY IF EXISTS "Admin manage exam_admission_cutoffs" ON public.exam_admission_cutoffs;
CREATE POLICY "Admin manage exam_admission_cutoffs" ON public.exam_admission_cutoffs
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.exam_categories;
DROP POLICY IF EXISTS "Allow write for all on exam_categories" ON public.exam_categories;
DROP POLICY IF EXISTS "Admin manage exam_categories" ON public.exam_categories;
CREATE POLICY "Admin manage exam_categories" ON public.exam_categories
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.exam_qualifying_cutoffs;
DROP POLICY IF EXISTS "Allow write for all on exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs;
DROP POLICY IF EXISTS "Admin manage exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs;
CREATE POLICY "Admin manage exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.exam_updates;
DROP POLICY IF EXISTS "Allow write for all on exam_updates" ON public.exam_updates;
DROP POLICY IF EXISTS "Admin manage exam_updates" ON public.exam_updates;
CREATE POLICY "Admin manage exam_updates" ON public.exam_updates
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.exams;
DROP POLICY IF EXISTS "Allow write for all on exams" ON public.exams;
DROP POLICY IF EXISTS "Admin manage exams" ON public.exams;
CREATE POLICY "Admin manage exams" ON public.exams
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.subjects;
DROP POLICY IF EXISTS "Allow write for all on subjects" ON public.subjects;
DROP POLICY IF EXISTS "Admin manage subjects" ON public.subjects;
CREATE POLICY "Admin manage subjects" ON public.subjects
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Allow all" ON public.topics;
DROP POLICY IF EXISTS "Allow write for all on topics" ON public.topics;
DROP POLICY IF EXISTS "Admin manage topics" ON public.topics;
CREATE POLICY "Admin manage topics" ON public.topics
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));
