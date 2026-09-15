-- ==============================================================================
-- Migration: Add age_as_on_date column to live_forms table
-- Supports official reference/cutoff date for Age Eligibility Calculations
-- ==============================================================================

-- 1. Add age_as_on_date column with pure DATE type
ALTER TABLE public.live_forms ADD COLUMN IF NOT EXISTS age_as_on_date DATE;

-- 2. Populate canonical cutoff reference dates for live government forms
-- India Post GDS Recruitment 2026:
-- Age is reckoned as on the last date of submission of applications (21.09.2026)
UPDATE public.live_forms
SET age_as_on_date = '2026-09-21'
WHERE slug = 'india-post-gds-recruitment-2026';

-- IBPS RRB Officer Scale I Recruitment 2026:
-- Official notification states: "Age is reckoned as on 01-09-2026"
UPDATE public.live_forms
SET age_as_on_date = '2026-09-01'
WHERE slug = 'ibps-rrb-officer-scale-i-recruitment-2026';

-- IBPS RRB Office Assistant Recruitment 2026:
-- Reckoned as on 01-09-2026
UPDATE public.live_forms
SET age_as_on_date = '2026-09-01'
WHERE slug = 'ibps-rrb-office-assistant-recruitment-2026';

-- SSC Combined Higher Secondary Level (CHSL) 2026:
-- Official SSC age cutoff reckoned as on 01-08-2026
UPDATE public.live_forms
SET age_as_on_date = '2026-08-01'
WHERE slug = 'ssc-chsl-recruitment-2026';

-- SSC Junior Engineer 2026:
-- Official SSC age cutoff reckoned as on 01-08-2026
UPDATE public.live_forms
SET age_as_on_date = '2026-08-01'
WHERE slug = 'ssc-je-recruitment-2026';

-- SSC Sub-Inspector (CPO) 2026:
-- Official SSC age cutoff reckoned as on 01-08-2026
UPDATE public.live_forms
SET age_as_on_date = '2026-08-01'
WHERE slug = 'ssc-cpo-recruitment-2026';
