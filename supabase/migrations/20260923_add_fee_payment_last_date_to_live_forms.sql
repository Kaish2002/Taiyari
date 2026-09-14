-- ==============================================================================
-- Migration: Add fee_payment_last_date column to live_forms
-- ==============================================================================

-- 1. Add fee_payment_last_date column with pure DATE type
ALTER TABLE public.live_forms ADD COLUMN IF NOT EXISTS fee_payment_last_date DATE;

-- 2. Populate canonical fee payment and application deadlines
-- SSC CHSL Recruitment 2026:
-- Application Start: 2026-09-07 ("7 Sep 2026")
-- Application Last Date: 2026-10-07 ("7 Oct 2026")
-- Online Fee Payment Last Date: 2026-10-08 ("8 Oct 2026")
-- Correction Window: 2026-10-14 to 2026-10-16 ("14 Oct 2026 – 16 Oct 2026")
UPDATE public.live_forms
SET
  application_start_date = '2026-09-07',
  application_last_date = '2026-10-07',
  fee_payment_last_date = '2026-10-08',
  correction_start_date = '2026-10-14',
  correction_last_date = '2026-10-16'
WHERE slug = 'ssc-chsl-recruitment-2026';

-- SSC Junior Engineer 2026:
-- Application Start: 2026-09-02 ("2 Sep 2026")
-- Application Last Date: 2026-09-22 ("22 Sep 2026")
-- Online Fee Payment Last Date: 2026-09-23 ("23 Sep 2026")
-- Correction Window: 2026-09-28 to 2026-09-30 ("28 Sep 2026 – 30 Sep 2026")
UPDATE public.live_forms
SET
  application_start_date = '2026-09-02',
  application_last_date = '2026-09-22',
  fee_payment_last_date = '2026-09-23',
  correction_start_date = '2026-09-28',
  correction_last_date = '2026-09-30'
WHERE slug = 'ssc-je-recruitment-2026';
