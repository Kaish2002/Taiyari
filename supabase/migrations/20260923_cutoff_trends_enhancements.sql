-- ==============================================================================
-- Migration: 20260923_cutoff_trends_enhancements.sql
-- Description: Cutoff Trends enhancements: ensuring schema defaults, GIN index,
--              and populating 100% verified historical Tier-I cutoff records for SSC CHSL
--              (List-I: LDC/JSA/Clerk-Cum-Typist) sourced directly from official Staff Selection Commission
--              (SSC) result write-up notifications across 2020-2025 with exact 5-decimal precision.
--              2026 examination cutoffs are kept at zero records because official
--              Tier-I cutoffs have not been declared by the Commission.
-- ==============================================================================

-- 1. Ensure cutoff_datasets column exists with jsonb DEFAULT '[]'::jsonb
ALTER TABLE IF EXISTS public.live_forms
  ADD COLUMN IF NOT EXISTS cutoff_datasets jsonb DEFAULT '[]'::jsonb;

-- 2. Create GIN index on cutoff_datasets for efficient querying
CREATE INDEX IF NOT EXISTS idx_live_forms_cutoff_datasets
  ON public.live_forms USING gin (cutoff_datasets);

-- 3. Update SSC CHSL Recruitment (id: 0ccfd84a-8ea1-4ff7-ae99-550ea17e9942)
--    with verified 2020-2025 Tier-I cutoff dataset preserving exact official 5-decimal precision.
UPDATE public.live_forms
SET cutoff_datasets = jsonb_build_array(
  jsonb_build_object(
    'id', 'ds-ssc-chsl-tier1',
    'title', 'SSC CHSL Tier-I Cutoff Marks – List-I (LDC/JSA/Clerk-Cum-Typist)',
    'stage', 'Tier-I CBT',
    'max_marks', 200,
    'cutoff_type', 'Normalized Marks',
    'is_enabled', true,
    'is_verified', true,
    'source_name', 'Staff Selection Commission (SSC) — CHSLE 2025 Tier-I Result Write-up',
    'source_url', 'https://ssc.gov.in/api/attachment/uploads/masterData/Results/writeup_27022026.pdf',
    'verified_date', '2026-02-27',
    'available_categories', jsonb_build_array('UR', 'OBC', 'EWS', 'SC', 'ST', 'ESM', 'OH', 'HH', 'VH', 'PwBD-Others'),
    'available_disciplines', jsonb_build_array(),
    'available_zones', jsonb_build_array(),
    'notes', 'Official Tier-I normalized cutoff marks for candidates shortlisted for Tier-II under List-I (LDC/JSA/Clerk-Cum-Typist), sourced directly from official SSC result write-up notifications. The 2026 Tier-I cutoff has not been released by the Commission and remains at zero records until official declaration.',
    'records', jsonb_build_array(
      -- 2025 Tier-I (Official SSC Write-up declared Feb 27, 2026 - List-I LDC/JSA/Clerk-Cum-Typist)
      jsonb_build_object('year', 2025, 'category', 'UR', 'cutoff_value', 144.25858, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2025, 'category', 'SC', 'cutoff_value', 125.40250, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2025, 'category', 'ST', 'cutoff_value', 115.25399, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2025, 'category', 'OBC', 'cutoff_value', 143.83055, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2025, 'category', 'EWS', 'cutoff_value', 141.42492, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2025, 'category', 'ESM', 'cutoff_value', 68.26439, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2025, 'category', 'OH', 'cutoff_value', 112.15049, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2025, 'category', 'HH', 'cutoff_value', 75.38893, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2025, 'category', 'VH', 'cutoff_value', 82.72930, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2025, 'category', 'PwBD-Others', 'cutoff_value', 55.33338, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),

      -- 2024 Tier-I (Result declared Sept 6, 2024 - List-I LDC/JSA)
      jsonb_build_object('year', 2024, 'category', 'UR', 'cutoff_value', 157.36168, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2024, 'category', 'OBC', 'cutoff_value', 156.61665, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2024, 'category', 'EWS', 'cutoff_value', 150.51731, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2024, 'category', 'SC', 'cutoff_value', 139.68408, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2024, 'category', 'ST', 'cutoff_value', 129.44568, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2024, 'category', 'ESM', 'cutoff_value', 78.23008, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2024, 'category', 'OH', 'cutoff_value', 124.70219, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2024, 'category', 'HH', 'cutoff_value', 81.06810, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2024, 'category', 'VH', 'cutoff_value', 123.78593, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2024, 'category', 'PwBD-Others', 'cutoff_value', 72.53530, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),

      -- 2023 Tier-I (Result declared Sept 27, 2023 - List-I LDC/JSA)
      jsonb_build_object('year', 2023, 'category', 'UR', 'cutoff_value', 153.91142, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2023, 'category', 'OBC', 'cutoff_value', 152.26953, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2023, 'category', 'EWS', 'cutoff_value', 151.09782, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2023, 'category', 'SC', 'cutoff_value', 136.41166, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2023, 'category', 'ST', 'cutoff_value', 124.52592, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2023, 'category', 'ESM', 'cutoff_value', 102.47651, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2023, 'category', 'OH', 'cutoff_value', 132.44172, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2023, 'category', 'HH', 'cutoff_value', 94.08797, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2023, 'category', 'VH', 'cutoff_value', 132.21752, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2023, 'category', 'PwBD-Others', 'cutoff_value', 115.27865, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),

      -- 2022 Tier-I (Result declared May 19, 2023 - List-I LDC/JSA)
      jsonb_build_object('year', 2022, 'category', 'UR', 'cutoff_value', 157.72984, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2022, 'category', 'OBC', 'cutoff_value', 153.25024, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2022, 'category', 'EWS', 'cutoff_value', 151.02975, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2022, 'category', 'SC', 'cutoff_value', 135.46972, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2022, 'category', 'ST', 'cutoff_value', 125.79702, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2022, 'category', 'ESM', 'cutoff_value', 97.98679, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2022, 'category', 'OH', 'cutoff_value', 122.72118, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2022, 'category', 'HH', 'cutoff_value', 86.70978, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2022, 'category', 'VH', 'cutoff_value', 138.31927, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2022, 'category', 'PwBD-Others', 'cutoff_value', 83.24763, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),

      -- 2021 Tier-I (Result declared August 4, 2022)
      jsonb_build_object('year', 2021, 'category', 'UR', 'cutoff_value', 140.18226, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2021, 'category', 'OBC', 'cutoff_value', 140.12370, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2021, 'category', 'EWS', 'cutoff_value', 131.40838, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2021, 'category', 'SC', 'cutoff_value', 112.86061, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2021, 'category', 'ST', 'cutoff_value', 104.78368, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2021, 'category', 'ESM', 'cutoff_value', 55.58610, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2021, 'category', 'OH', 'cutoff_value', 107.63592, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2021, 'category', 'HH', 'cutoff_value', 65.89994, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2021, 'category', 'VH', 'cutoff_value', 89.87114, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2021, 'category', 'PwBD-Others', 'cutoff_value', 56.41375, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),

      -- 2020 Tier-I (Result declared October 27, 2021)
      jsonb_build_object('year', 2020, 'category', 'UR', 'cutoff_value', 141.88884, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2020, 'category', 'OBC', 'cutoff_value', 139.46324, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2020, 'category', 'EWS', 'cutoff_value', 117.59934, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2020, 'category', 'SC', 'cutoff_value', 114.16301, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2020, 'category', 'ST', 'cutoff_value', 108.88563, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2020, 'category', 'ESM', 'cutoff_value', 72.10346, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2020, 'category', 'OH', 'cutoff_value', 106.37516, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2020, 'category', 'HH', 'cutoff_value', 63.80870, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2020, 'category', 'VH', 'cutoff_value', 93.81684, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks'),
      jsonb_build_object('year', 2020, 'category', 'PwBD-Others', 'cutoff_value', 51.12050, 'stage', 'Tier-I CBT', 'max_marks', 200, 'cutoff_type', 'Normalized Marks')
    )
  )
),
updated_at = NOW()
WHERE id = '0ccfd84a-8ea1-4ff7-ae99-550ea17e9942'
   OR slug = 'ssc-combined-higher-secondary-level-chsl-recruitment-2026';
