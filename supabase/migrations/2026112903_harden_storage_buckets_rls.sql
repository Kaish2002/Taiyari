-- ==============================================================================
-- Migration: 2026112903_harden_storage_buckets_rls.sql
-- Issue ID: TB-SEC-P0-004
-- Purpose:
--   1. Remove blanket authenticated SELECT policies on private 'documents' and 'CA' buckets.
--   2. Update storage.objects admin policies from legacy is_admin(auth.uid()) to
--      is_admin(public.current_user_profile_id()) for dual-stack Clerk compatibility.
-- ==============================================================================

BEGIN;

-- 1. Remove blanket authenticated read access to unpublished/draft/processing storage objects
DROP POLICY IF EXISTS "documents_read_authenticated" ON storage.objects;
DROP POLICY IF EXISTS "CA bucket read authenticated" ON storage.objects;

-- 2. Update admin storage policies to use current_user_profile_id()
-- documents bucket
DROP POLICY IF EXISTS "Admin insert documents" ON storage.objects;
DROP POLICY IF EXISTS "Admin update documents" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete documents" ON storage.objects;

CREATE POLICY "Admin insert documents" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documents' AND public.is_admin(public.current_user_profile_id()));

CREATE POLICY "Admin update documents" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'documents' AND public.is_admin(public.current_user_profile_id()))
  WITH CHECK (bucket_id = 'documents' AND public.is_admin(public.current_user_profile_id()));

CREATE POLICY "Admin delete documents" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'documents' AND public.is_admin(public.current_user_profile_id()));

-- public-assets bucket
DROP POLICY IF EXISTS "Admin insert public-assets" ON storage.objects;
DROP POLICY IF EXISTS "Admin update public-assets" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete public-assets" ON storage.objects;

CREATE POLICY "Admin insert public-assets" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'public-assets' AND public.is_admin(public.current_user_profile_id()));

CREATE POLICY "Admin update public-assets" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'public-assets' AND public.is_admin(public.current_user_profile_id()))
  WITH CHECK (bucket_id = 'public-assets' AND public.is_admin(public.current_user_profile_id()));

CREATE POLICY "Admin delete public-assets" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'public-assets' AND public.is_admin(public.current_user_profile_id()));

-- question-assets bucket
DROP POLICY IF EXISTS "Admin insert question-assets" ON storage.objects;
DROP POLICY IF EXISTS "Admin update question-assets" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete question-assets" ON storage.objects;

CREATE POLICY "Admin insert question-assets" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'question-assets' AND public.is_admin(public.current_user_profile_id()));

CREATE POLICY "Admin update question-assets" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'question-assets' AND public.is_admin(public.current_user_profile_id()))
  WITH CHECK (bucket_id = 'question-assets' AND public.is_admin(public.current_user_profile_id()));

CREATE POLICY "Admin delete question-assets" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'question-assets' AND public.is_admin(public.current_user_profile_id()));

-- CA bucket
DROP POLICY IF EXISTS "CA bucket admin insert" ON storage.objects;
DROP POLICY IF EXISTS "CA bucket admin update" ON storage.objects;
DROP POLICY IF EXISTS "CA bucket admin delete" ON storage.objects;

CREATE POLICY "CA bucket admin insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'CA' AND public.is_admin(public.current_user_profile_id()));

CREATE POLICY "CA bucket admin update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'CA' AND public.is_admin(public.current_user_profile_id()))
  WITH CHECK (bucket_id = 'CA' AND public.is_admin(public.current_user_profile_id()));

CREATE POLICY "CA bucket admin delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'CA' AND public.is_admin(public.current_user_profile_id()));

-- exam-guides bucket
DROP POLICY IF EXISTS "exam_guides_admin_storage" ON storage.objects;

CREATE POLICY "exam_guides_admin_storage" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'exam-guides' AND public.is_admin(public.current_user_profile_id()))
  WITH CHECK (bucket_id = 'exam-guides' AND public.is_admin(public.current_user_profile_id()));

COMMIT;
