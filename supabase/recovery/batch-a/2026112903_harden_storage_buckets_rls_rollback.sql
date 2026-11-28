-- ==============================================================================
-- Rollback: 2026112903_harden_storage_buckets_rls_rollback.sql
-- Note: Reverts admin policies if needed; does NOT re-open blanket bucket reads
-- unless explicitly required during an incident.
-- ==============================================================================

BEGIN;

DROP POLICY IF EXISTS "exam_guides_admin_storage" ON storage.objects;
CREATE POLICY "exam_guides_admin_storage" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'exam-guides' AND public.is_admin(auth.uid()))
  WITH CHECK (bucket_id = 'exam-guides' AND public.is_admin(auth.uid()));

COMMIT;
