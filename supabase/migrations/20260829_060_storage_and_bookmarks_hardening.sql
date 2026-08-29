-- ==============================================================================
-- 20260829_060_storage_and_bookmarks_hardening.sql
-- 1. Private storage bucket for documents + signed URL policies
-- 2. Storage write policies for public-assets
-- 3. Bookmarks content_type check constraint to include 'live_form'
-- 4. Question options option_key check constraint to support 'E'
-- 5. Hardening public.is_admin() search_path
-- ==============================================================================

-- 1. MAKE DOCUMENTS BUCKET PRIVATE
UPDATE storage.buckets SET public = false WHERE id = 'documents';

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
