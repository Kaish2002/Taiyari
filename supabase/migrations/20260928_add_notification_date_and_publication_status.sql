-- ==============================================================================
-- Migration: Add notification_date and publication_status to live_forms
-- ==============================================================================

-- 1. Add notification_date column (pure DATE type, independent first-class field)
ALTER TABLE public.live_forms ADD COLUMN IF NOT EXISTS notification_date DATE;

-- 2. Add publication_status column with default 'published'
ALTER TABLE public.live_forms ADD COLUMN IF NOT EXISTS publication_status TEXT NOT NULL DEFAULT 'published' CHECK (publication_status IN ('published', 'draft'));

-- 3. Index for fast public lookup
CREATE INDEX IF NOT EXISTS idx_live_forms_publication_status ON public.live_forms(publication_status);

-- 4. Backfill existing records: ensure publication_status matches existing status
UPDATE public.live_forms
SET publication_status = CASE
  WHEN status = 'draft' THEN 'draft'
  ELSE 'published'
END
WHERE publication_status IS NULL OR publication_status != CASE WHEN status = 'draft' THEN 'draft' ELSE 'published' END;

-- 5. Backfill notification dates for verified existing recruitments
-- SSC CHSL 2026: Official Notification was released on 2026-09-07
UPDATE public.live_forms
SET notification_date = '2026-09-07'
WHERE slug = 'ssc-chsl-recruitment-2026' AND notification_date IS NULL;

-- 6. Update Public Read RLS policy to respect publication_status
DROP POLICY IF EXISTS "Public read live_forms" ON public.live_forms;

CREATE POLICY "Public read live_forms" ON public.live_forms
    FOR SELECT TO anon, authenticated
    USING (
      (publication_status = 'published' AND status != 'draft')
      OR (auth.uid() IS NOT NULL AND is_admin(auth.uid()))
    );
