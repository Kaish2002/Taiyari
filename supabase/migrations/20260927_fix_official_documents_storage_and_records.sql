-- ==============================================================================
-- 20260927_fix_official_documents_storage_and_records.sql
-- Fix Live Forms Official Documents Storage References and Records
--
-- 1. Updates RRB NTPC Graduate document to store stable storage references
--    (storage_bucket = 'notification', storage_path = 'ntpc-graduate.webp')
-- 2. Removes corrupted token suffix from url field
-- ==============================================================================

UPDATE public.live_forms
SET documents = jsonb_set(
  documents,
  '{1}',
  jsonb_build_object(
    'id', 'doc-1790002060543',
    'title', 'Official Notification PDF',
    'type', 'Official Notification',
    'description', 'Official Centralized Employment Notice for RRB NTPC Graduate Recruitment 2026.',
    'url', 'https://fgeynvegdligvuqwprks.supabase.co/storage/v1/object/sign/notification/ntpc-graduate.webp',
    'download_url', 'https://rrb.indianrailways.gov.in',
    'storage_bucket', 'notification',
    'storage_path', 'ntpc-graduate.webp',
    'mime_type', 'image/webp',
    'file_size', '2.5 MB',
    'updated_date', '2026-09-21',
    'is_verified', true
  )
)
WHERE slug = 'rrb-ntpc-graduate-recruitment-2026'
  AND jsonb_array_length(documents) >= 2
  AND documents->1->>'id' = 'doc-1790002060543';
