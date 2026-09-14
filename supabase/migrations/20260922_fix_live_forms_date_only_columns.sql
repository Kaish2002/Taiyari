-- ==============================================================================
-- Migration: Fix Live Forms Date-Only Columns & Eliminate Timezone Shifting
-- ==============================================================================

-- 1. Alter public.live_forms date columns from TIMESTAMPTZ to DATE
-- Using (col AT TIME ZONE 'UTC')::date cleanly extracts the intended calendar date
-- from existing timestamps (e.g. 2026-09-30 23:59:59+00 -> 2026-09-30).

ALTER TABLE public.live_forms
  ALTER COLUMN application_start_date TYPE DATE USING (application_start_date AT TIME ZONE 'UTC')::date,
  ALTER COLUMN application_last_date TYPE DATE USING (application_last_date AT TIME ZONE 'UTC')::date,
  ALTER COLUMN correction_start_date TYPE DATE USING (
    CASE WHEN correction_start_date IS NOT NULL THEN (correction_start_date AT TIME ZONE 'UTC')::date ELSE NULL END
  ),
  ALTER COLUMN correction_last_date TYPE DATE USING (
    CASE WHEN correction_last_date IS NOT NULL THEN (correction_last_date AT TIME ZONE 'UTC')::date ELSE NULL END
  );

-- 2. Ensure SSC CPO Recruitment 2026 has canonical date-only values:
-- Application Start: 2026-09-10 (10 Sep 2026)
-- Application Last: 2026-09-30 (30 Sep 2026)
-- Correction Window: 2026-10-08 – 2026-10-11 (8 Oct 2026 – 11 Oct 2026)
UPDATE public.live_forms
SET
  application_start_date = '2026-09-10',
  application_last_date = '2026-09-30',
  correction_start_date = '2026-10-08',
  correction_last_date = '2026-10-11'
WHERE slug = 'ssc-cpo-recruitment-2026';
