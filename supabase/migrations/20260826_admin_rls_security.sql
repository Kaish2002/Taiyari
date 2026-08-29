-- ==============================================================================
-- TaiyariBook Production Row Level Security (RLS) & Admin Access Controls
-- ==============================================================================

-- 1. Helper function to verify admin status
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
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

-- 2. Add status column to current_affairs if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'current_affairs' AND column_name = 'status'
  ) THEN
    ALTER TABLE public.current_affairs ADD COLUMN status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'scheduled'));
  END IF;
END $$;

-- 3. Drop open / permissive write policies on content tables
DROP POLICY IF EXISTS "Admin write exam_categories" ON public.exam_categories;
DROP POLICY IF EXISTS "Admin manage exam_categories" ON public.exam_categories;
DROP POLICY IF EXISTS "Admin write exams" ON public.exams;
DROP POLICY IF EXISTS "Admin manage exams" ON public.exams;
DROP POLICY IF EXISTS "Admin write subjects" ON public.subjects;
DROP POLICY IF EXISTS "Admin manage subjects" ON public.subjects;
DROP POLICY IF EXISTS "Admin write topics" ON public.topics;
DROP POLICY IF EXISTS "Admin manage topics" ON public.topics;
DROP POLICY IF EXISTS "Admin write questions" ON public.questions;
DROP POLICY IF EXISTS "Admin manage questions" ON public.questions;
DROP POLICY IF EXISTS "Admin write question_options" ON public.question_options;
DROP POLICY IF EXISTS "Admin manage question_options" ON public.question_options;
DROP POLICY IF EXISTS "Admin write mock_tests" ON public.mock_tests;
DROP POLICY IF EXISTS "Admin manage mock_tests" ON public.mock_tests;
DROP POLICY IF EXISTS "Admin write mock_test_questions" ON public.mock_test_questions;
DROP POLICY IF EXISTS "Admin manage mock_test_questions" ON public.mock_test_questions;
DROP POLICY IF EXISTS "Admin write current_affairs" ON public.current_affairs;
DROP POLICY IF EXISTS "Admin manage current_affairs" ON public.current_affairs;
DROP POLICY IF EXISTS "Admin manage ca_categories" ON public.current_affairs_categories;
DROP POLICY IF EXISTS "Admin manage ca_quizzes" ON public.current_affairs_quizzes;
DROP POLICY IF EXISTS "Admin manage ca_quiz_questions" ON public.current_affairs_quiz_questions;
DROP POLICY IF EXISTS "Admin write study_materials" ON public.study_materials;
DROP POLICY IF EXISTS "Admin manage study_materials" ON public.study_materials;
DROP POLICY IF EXISTS "Admin manage pyq_papers" ON public.pyq_papers;
DROP POLICY IF EXISTS "Admin manage question_reports" ON public.question_reports;
DROP POLICY IF EXISTS "Admin manage exam_subjects" ON public.exam_subjects;

-- 4. Create Strict Admin Management Policies (INSERT, UPDATE, DELETE only for is_admin)

-- Exam Categories
CREATE POLICY "Admin manage exam_categories" ON public.exam_categories
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Exams
CREATE POLICY "Admin manage exams" ON public.exams
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Subjects
CREATE POLICY "Admin manage subjects" ON public.subjects
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Topics
CREATE POLICY "Admin manage topics" ON public.topics
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Questions
CREATE POLICY "Admin manage questions" ON public.questions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Question Options
CREATE POLICY "Admin manage question_options" ON public.question_options
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Mock Tests
CREATE POLICY "Admin manage mock_tests" ON public.mock_tests
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Mock Test Questions
CREATE POLICY "Admin manage mock_test_questions" ON public.mock_test_questions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Current Affairs Categories
CREATE POLICY "Admin manage ca_categories" ON public.current_affairs_categories
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Current Affairs
CREATE POLICY "Admin manage current_affairs" ON public.current_affairs
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Current Affairs Quizzes
CREATE POLICY "Admin manage ca_quizzes" ON public.current_affairs_quizzes
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Current Affairs Quiz Questions
CREATE POLICY "Admin manage ca_quiz_questions" ON public.current_affairs_quiz_questions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Study Materials
CREATE POLICY "Admin manage study_materials" ON public.study_materials
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- PYQ Papers
CREATE POLICY "Admin manage pyq_papers" ON public.pyq_papers
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Question Reports
CREATE POLICY "Admin manage question_reports" ON public.question_reports
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Exam Subjects
CREATE POLICY "Admin manage exam_subjects" ON public.exam_subjects
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Support Requests (Admin full access)
DROP POLICY IF EXISTS "admin_select" ON public.support_requests;
DROP POLICY IF EXISTS "Admin manage support_requests" ON public.support_requests;
CREATE POLICY "Admin manage support_requests" ON public.support_requests
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 5. Storage Security Policies for TaiyariBook Buckets
DROP POLICY IF EXISTS "Admin manage all storage" ON storage.objects;
DROP POLICY IF EXISTS "Admin insert documents" ON storage.objects;
DROP POLICY IF EXISTS "Admin update documents" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete documents" ON storage.objects;
DROP POLICY IF EXISTS "Admin insert question-assets" ON storage.objects;
DROP POLICY IF EXISTS "Admin update question-assets" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete question-assets" ON storage.objects;

-- Admin upload to documents
CREATE POLICY "Admin insert documents" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documents' AND public.is_admin(auth.uid()));

-- Admin update in documents
CREATE POLICY "Admin update documents" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'documents' AND public.is_admin(auth.uid()))
  WITH CHECK (bucket_id = 'documents' AND public.is_admin(auth.uid()));

-- Admin delete from documents
CREATE POLICY "Admin delete documents" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'documents' AND public.is_admin(auth.uid()));

-- Admin upload to question-assets
CREATE POLICY "Admin insert question-assets" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'question-assets' AND public.is_admin(auth.uid()));

-- Admin update in question-assets
CREATE POLICY "Admin update question-assets" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'question-assets' AND public.is_admin(auth.uid()))
  WITH CHECK (bucket_id = 'question-assets' AND public.is_admin(auth.uid()));

-- Admin delete from question-assets
CREATE POLICY "Admin delete question-assets" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'question-assets' AND public.is_admin(auth.uid()));
