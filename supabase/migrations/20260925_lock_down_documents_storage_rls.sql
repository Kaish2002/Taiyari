-- ==============================================================================
-- 20260925_lock_down_documents_storage_rls.sql
-- Security Hardening: Lock down private 'documents' storage bucket RLS
-- 
-- 1. Ensure 'documents' bucket remains private (public = false).
-- 2. Revoke overly broad 'documents_read_authenticated' policy (which allowed
--    any authenticated user to read all files in the bucket, including raw admin uploads).
-- 3. Grant full storage privileges (SELECT, INSERT, UPDATE, DELETE) exclusively to
--    administrators and super administrators.
-- 4. Grant path-restricted read (SELECT) privileges to authenticated students strictly
--    for student-facing assets:
--      - exam-pdfs/%        (Solved question paper PDFs)
--      - study-materials/%  (Official preparation study notes)
--      - live-forms/%       (Government recruitment notification guides)
-- 5. Administrative-only folders (such as 'pyq_raw_pdfs/%' and processing drafts)
--    remain strictly inaccessible to regular users and students.
-- 6. Anonymous users have no direct storage access.
-- ==============================================================================

-- 1. Guarantee bucket is private
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- 2. Drop the overly broad policy
DROP POLICY IF EXISTS "documents_read_authenticated" ON storage.objects;
DROP POLICY IF EXISTS "documents_admin_all" ON storage.objects;
DROP POLICY IF EXISTS "documents_student_read_published" ON storage.objects;

-- 3. Administrator full management policy
CREATE POLICY "documents_admin_all" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'documents' 
    AND public.is_admin(auth.uid())
  )
  WITH CHECK (
    bucket_id = 'documents' 
    AND public.is_admin(auth.uid())
  );

-- 4. Publication-gated read policy for authenticated users
-- Verifies that objects are not just named with a prefix, but actually attached to a published record.
CREATE POLICY "documents_student_read_published" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'documents'
    AND (
      -- 4a. Solved Exam Paper PDFs: must be attached to a published paper
      (
        name LIKE 'exam-pdfs/%'
        AND EXISTS (
          SELECT 1 FROM public.pyq_papers
          WHERE pyq_papers.pdf_storage_path = storage.objects.name
            AND pyq_papers.status = 'published'
        )
      )
      OR
      -- 4b. Study Materials: must be registered in study_materials table
      (
        name LIKE 'study-materials/%'
        AND EXISTS (
          SELECT 1 FROM public.study_materials
          WHERE study_materials.file_storage_path = storage.objects.name
             OR study_materials.file_url LIKE '%' || storage.objects.name
        )
      )
      OR
      -- 4c. Live Government Form Guides: must be attached to an active/published form
      (
        name LIKE 'live-forms/%'
        AND EXISTS (
          SELECT 1 FROM public.live_forms
          WHERE live_forms.status IN ('published', 'active', 'LIVE')
            AND (
              live_forms.exam_guide->>'file_storage_path' = storage.objects.name
              OR live_forms.exam_guide->>'file_url' LIKE '%' || storage.objects.name
            )
        )
      )
    )
  );
