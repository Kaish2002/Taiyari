-- ============================================================================
-- TAIYARIBOOK PHASE 2: CONTENT PRODUCTION, REVIEW & PUBLISHING WORKFLOW
-- Date: 2026-09-04
-- ============================================================================

-- 1. ADD OWNERSHIP & REVIEW COLUMNS TO CORE CONTENT REPOSITORIES
-- CURRENT AFFAIRS
ALTER TABLE public.current_affairs
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS review_feedback TEXT;

-- STUDY MATERIALS
ALTER TABLE public.study_materials
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS review_feedback TEXT;

-- QUESTIONS
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS review_feedback TEXT;

-- MOCK TESTS
ALTER TABLE public.mock_tests
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS review_feedback TEXT;

-- PRACTICE SETS
ALTER TABLE public.practice_sets
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS review_feedback TEXT;

-- LIVE FORMS
ALTER TABLE public.live_forms
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS review_feedback TEXT;

-- 2. CREATE DEDICATED CONTENT REVIEWS TABLE FOR AUDIT AND FEEDBACK
CREATE TABLE IF NOT EXISTS public.content_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type TEXT NOT NULL, -- 'current_affairs', 'questions', 'study_materials', 'mock_tests', 'practice_sets', 'live_forms'
  content_id UUID NOT NULL,
  reviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewer_email TEXT NOT NULL,
  action TEXT NOT NULL, -- 'submitted', 'in_review', 'changes_requested', 'approved', 'published', 'archived'
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_content_reviews_content ON public.content_reviews (content_type, content_id);
CREATE INDEX IF NOT EXISTS idx_content_reviews_reviewer ON public.content_reviews (reviewer_id);
CREATE INDEX IF NOT EXISTS idx_content_reviews_created ON public.content_reviews (created_at DESC);

ALTER TABLE public.content_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read content reviews" ON public.content_reviews;
CREATE POLICY "Admins read content reviews"
  ON public.content_reviews
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins insert content reviews" ON public.content_reviews;
CREATE POLICY "Admins insert content reviews"
  ON public.content_reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

-- 3. INSERT NEW WORKFLOW PERMISSIONS INTO admin_permissions
INSERT INTO public.admin_permissions (id, name, module, description)
VALUES
  ('submit_content', 'Submit Content for Review', 'content', 'Submit draft content to review queue for editorial approval'),
  ('review_content', 'Review Content Submissions', 'content', 'Inspect submitted content and request editorial changes'),
  ('approve_content', 'Approve Content', 'content', 'Approve reviewed content and mark it ready for publishing'),
  ('publish_content', 'Publish & Schedule Content', 'content', 'Publish approved content or configure publication schedules'),
  ('archive_content', 'Archive Live Content', 'content', 'Archive or unpublish previously active content')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description;

-- 4. MAP WORKFLOW PERMISSIONS TO ROLES
-- SUPER ADMIN GETS ALL 5
INSERT INTO public.admin_role_permissions (role_id, permission_id)
VALUES
  ('super_admin', 'submit_content'),
  ('super_admin', 'review_content'),
  ('super_admin', 'approve_content'),
  ('super_admin', 'publish_content'),
  ('super_admin', 'archive_content')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- ADMIN GETS ALL 5
INSERT INTO public.admin_role_permissions (role_id, permission_id)
VALUES
  ('admin', 'submit_content'),
  ('admin', 'review_content'),
  ('admin', 'approve_content'),
  ('admin', 'publish_content'),
  ('admin', 'archive_content')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- MODERATOR GETS SUBMIT PERMISSION
INSERT INTO public.admin_role_permissions (role_id, permission_id)
VALUES
  ('moderator', 'submit_content')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- 5. HARDEN PUBLIC READ RLS: PUBLIC USERS ONLY SEE PUBLISHED CONTENT
-- CURRENT AFFAIRS
DROP POLICY IF EXISTS "Allow public read current_affairs" ON public.current_affairs;
CREATE POLICY "Allow public read current_affairs"
  ON public.current_affairs
  FOR SELECT
  TO public
  USING ((status = 'published') OR public.is_admin(auth.uid()));

-- STUDY MATERIALS
DROP POLICY IF EXISTS "Allow public read study_materials" ON public.study_materials;
CREATE POLICY "Allow public read study_materials"
  ON public.study_materials
  FOR SELECT
  TO public
  USING ((status = 'published') OR public.is_admin(auth.uid()));

-- QUESTIONS
DROP POLICY IF EXISTS "Allow public read questions" ON public.questions;
CREATE POLICY "Allow public read questions"
  ON public.questions
  FOR SELECT
  TO public
  USING ((status = 'published') OR public.is_admin(auth.uid()));

-- MOCK TESTS
DROP POLICY IF EXISTS "Allow public read mock_tests" ON public.mock_tests;
CREATE POLICY "Allow public read mock_tests"
  ON public.mock_tests
  FOR SELECT
  TO public
  USING ((status = 'published') OR public.is_admin(auth.uid()));

-- LIVE FORMS
DROP POLICY IF EXISTS "Allow public read live_forms" ON public.live_forms;
CREATE POLICY "Allow public read live_forms"
  ON public.live_forms
  FOR SELECT
  TO public
  USING ((status = 'published') OR public.is_admin(auth.uid()));

-- PYQ PAPERS
DROP POLICY IF EXISTS "Allow public read pyq_papers" ON public.pyq_papers;
CREATE POLICY "Allow public read pyq_papers"
  ON public.pyq_papers
  FOR SELECT
  TO public
  USING ((status = 'published') OR public.is_admin(auth.uid()));

-- 6. ENSURE STORAGE BUCKET POLICIES FOR public-assets MEDIA LIBRARY
INSERT INTO storage.buckets (id, name, public)
VALUES ('public-assets', 'public-assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Allow public read on public-assets
DROP POLICY IF EXISTS "Public Read public-assets" ON storage.objects;
CREATE POLICY "Public Read public-assets"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'public-assets');

-- Allow authenticated admins to upload to public-assets
DROP POLICY IF EXISTS "Admins upload public-assets" ON storage.objects;
CREATE POLICY "Admins upload public-assets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'public-assets' AND public.is_admin(auth.uid()));

-- Allow authenticated admins to update public-assets
DROP POLICY IF EXISTS "Admins update public-assets" ON storage.objects;
CREATE POLICY "Admins update public-assets"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'public-assets' AND public.is_admin(auth.uid()));

-- Allow authenticated admins to delete public-assets
DROP POLICY IF EXISTS "Admins delete public-assets" ON storage.objects;
CREATE POLICY "Admins delete public-assets"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'public-assets' AND public.is_admin(auth.uid()));
