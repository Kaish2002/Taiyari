-- ==============================================================================
-- MIGRATION: CREATE EXAM CUTOFFS TABLES & ENHANCE NEET DATA
-- ==============================================================================

-- 1. CREATE QUALIFYING CUTOFFS TABLE
CREATE TABLE IF NOT EXISTS public.exam_qualifying_cutoffs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID REFERENCES public.exams(id) ON DELETE CASCADE,
    year INTEGER NOT NULL,
    category TEXT NOT NULL,
    qualifying_percentile TEXT NOT NULL,
    cutoff_score_range TEXT NOT NULL,
    candidates_qualified INTEGER,
    source_name TEXT NOT NULL DEFAULT 'NTA',
    source_url TEXT NOT NULL DEFAULT 'https://neet.nta.nic.in/',
    last_verified_at DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exam_qualifying_cutoffs_exam_year ON public.exam_qualifying_cutoffs(exam_id, year DESC);

ALTER TABLE public.exam_qualifying_cutoffs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs;
DROP POLICY IF EXISTS "Admin manage exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs;

CREATE POLICY "Public read exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs
    FOR SELECT USING (true);

CREATE POLICY "Admin manage exam_qualifying_cutoffs" ON public.exam_qualifying_cutoffs
    FOR ALL TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));


-- 2. CREATE ADMISSION / COUNSELLING CLOSING RANKS TABLE
CREATE TABLE IF NOT EXISTS public.exam_admission_cutoffs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID REFERENCES public.exams(id) ON DELETE CASCADE,
    year INTEGER NOT NULL,
    college_name TEXT NOT NULL,
    course TEXT NOT NULL DEFAULT 'MBBS',
    counselling_authority TEXT NOT NULL DEFAULT 'MCC AIQ',
    quota TEXT NOT NULL DEFAULT 'All India Quota',
    category TEXT NOT NULL,
    round TEXT NOT NULL DEFAULT 'Round 1',
    opening_rank INTEGER,
    closing_rank INTEGER NOT NULL,
    closing_score NUMERIC(6,2),
    source_name TEXT NOT NULL DEFAULT 'MCC',
    source_url TEXT NOT NULL DEFAULT 'https://mcc.nic.in/',
    last_verified_at DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exam_admission_cutoffs_lookup ON public.exam_admission_cutoffs(exam_id, year DESC, course, category);

ALTER TABLE public.exam_admission_cutoffs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read exam_admission_cutoffs" ON public.exam_admission_cutoffs;
DROP POLICY IF EXISTS "Admin manage exam_admission_cutoffs" ON public.exam_admission_cutoffs;

CREATE POLICY "Public read exam_admission_cutoffs" ON public.exam_admission_cutoffs
    FOR SELECT USING (true);

CREATE POLICY "Admin manage exam_admission_cutoffs" ON public.exam_admission_cutoffs
    FOR ALL TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));


-- 3. SEED OFFICIAL NEET UG QUALIFYING CUTOFF DATA (2024, 2023, 2022)
INSERT INTO public.exam_qualifying_cutoffs (
    exam_id, year, category, qualifying_percentile, cutoff_score_range, candidates_qualified, source_name, source_url, last_verified_at
) VALUES 
-- NEET UG 2024 Official NTA Cutoffs
('22222222-2222-2222-2222-222222222212', 2024, 'UR / EWS', '50th Percentile', '720 - 164', 1165904, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2024-06-04'),
('22222222-2222-2222-2222-222222222212', 2024, 'OBC', '40th Percentile', '163 - 129', 100769, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2024-06-04'),
('22222222-2222-2222-2222-222222222212', 2024, 'SC', '40th Percentile', '163 - 129', 34326, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2024-06-04'),
('22222222-2222-2222-2222-222222222212', 2024, 'ST', '40th Percentile', '163 - 129', 14478, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2024-06-04'),
('22222222-2222-2222-2222-222222222212', 2024, 'UR / EWS - PwBD', '45th Percentile', '163 - 146', 455, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2024-06-04'),
('22222222-2222-2222-2222-222222222212', 2024, 'OBC - PwBD', '40th Percentile', '145 - 129', 270, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2024-06-04'),
('22222222-2222-2222-2222-222222222212', 2024, 'SC - PwBD', '40th Percentile', '145 - 129', 55, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2024-06-04'),
('22222222-2222-2222-2222-222222222212', 2024, 'ST - PwBD', '40th Percentile', '145 - 129', 11, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2024-06-04'),

-- NEET UG 2023 Official NTA Cutoffs
('22222222-2222-2222-2222-222222222212', 2023, 'UR / EWS', '50th Percentile', '720 - 137', 1014372, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2023-06-13'),
('22222222-2222-2222-2222-222222222212', 2023, 'OBC', '40th Percentile', '136 - 107', 88592, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2023-06-13'),
('22222222-2222-2222-2222-222222222212', 2023, 'SC', '40th Percentile', '136 - 107', 29918, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2023-06-13'),
('22222222-2222-2222-2222-222222222212', 2023, 'ST', '40th Percentile', '136 - 107', 12437, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2023-06-13'),
('22222222-2222-2222-2222-222222222212', 2023, 'UR / EWS - PwBD', '45th Percentile', '136 - 121', 405, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2023-06-13'),
('22222222-2222-2222-2222-222222222212', 2023, 'OBC - PwBD', '40th Percentile', '120 - 107', 179, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2023-06-13'),
('22222222-2222-2222-2222-222222222212', 2023, 'SC - PwBD', '40th Percentile', '120 - 107', 50, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2023-06-13'),
('22222222-2222-2222-2222-222222222212', 2023, 'ST - PwBD', '40th Percentile', '120 - 108', 23, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2023-06-13'),

-- NEET UG 2022 Official NTA Cutoffs
('22222222-2222-2222-2222-222222222212', 2022, 'UR / EWS', '50th Percentile', '715 - 117', 881402, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2022-09-07'),
('22222222-2222-2222-2222-222222222212', 2022, 'OBC', '40th Percentile', '116 - 93', 74458, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2022-09-07'),
('22222222-2222-2222-2222-222222222212', 2022, 'SC', '40th Percentile', '116 - 93', 26087, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2022-09-07'),
('22222222-2222-2222-2222-222222222212', 2022, 'ST', '40th Percentile', '116 - 93', 10565, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2022-09-07'),
('22222222-2222-2222-2222-222222222212', 2022, 'UR / EWS - PwBD', '45th Percentile', '116 - 105', 328, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2022-09-07'),
('22222222-2222-2222-2222-222222222212', 2022, 'OBC / SC / ST - PwBD', '40th Percentile', '104 - 93', 170, 'NTA Official Result Bulletin', 'https://neet.nta.nic.in/', '2022-09-07');


-- 4. SEED OFFICIAL MCC AIQ ADMISSION / COUNSELLING CLOSING RANKS (2024 & 2023)
INSERT INTO public.exam_admission_cutoffs (
    exam_id, year, college_name, course, counselling_authority, quota, category, round, opening_rank, closing_rank, closing_score, source_name, source_url, last_verified_at
) VALUES
-- AIIMS New Delhi (MBBS)
('22222222-2222-2222-2222-222222222212', 2024, 'All India Institute of Medical Sciences (AIIMS), New Delhi', 'MBBS', 'MCC AIQ', 'All India Quota', 'General', 'Round 1', 1, 57, 715.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'All India Institute of Medical Sciences (AIIMS), New Delhi', 'MBBS', 'MCC AIQ', 'All India Quota', 'OBC', 'Round 1', 58, 255, 710.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'All India Institute of Medical Sciences (AIIMS), New Delhi', 'MBBS', 'MCC AIQ', 'All India Quota', 'EWS', 'Round 1', 82, 229, 710.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'All India Institute of Medical Sciences (AIIMS), New Delhi', 'MBBS', 'MCC AIQ', 'All India Quota', 'SC', 'Round 1', 125, 989, 695.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'All India Institute of Medical Sciences (AIIMS), New Delhi', 'MBBS', 'MCC AIQ', 'All India Quota', 'ST', 'Round 1', 280, 1628, 688.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),

-- Maulana Azad Medical College (MAMC), New Delhi
('22222222-2222-2222-2222-222222222212', 2024, 'Maulana Azad Medical College (MAMC), New Delhi', 'MBBS', 'MCC AIQ', 'All India Quota', 'General', 'Round 1', 59, 85, 712.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'Maulana Azad Medical College (MAMC), New Delhi', 'MBBS', 'MCC AIQ', 'All India Quota', 'OBC', 'Round 1', 110, 392, 705.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'Maulana Azad Medical College (MAMC), New Delhi', 'MBBS', 'MCC AIQ', 'All India Quota', 'SC', 'Round 1', 650, 1540, 690.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'Maulana Azad Medical College (MAMC), New Delhi', 'MBBS', 'MCC AIQ', 'All India Quota', 'ST', 'Round 1', 1200, 3950, 672.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),

-- VMMC & Safdarjung Hospital, New Delhi
('22222222-2222-2222-2222-222222222212', 2024, 'Vardhman Mahavir Medical College (VMMC) & Safdarjung Hospital, New Delhi', 'MBBS', 'MCC AIQ', 'All India Quota', 'General', 'Round 1', 86, 107, 710.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'Vardhman Mahavir Medical College (VMMC) & Safdarjung Hospital, New Delhi', 'MBBS', 'MCC AIQ', 'All India Quota', 'OBC', 'Round 1', 140, 458, 702.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'Vardhman Mahavir Medical College (VMMC) & Safdarjung Hospital, New Delhi', 'MBBS', 'MCC AIQ', 'All India Quota', 'SC', 'Round 1', 890, 1985, 685.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),

-- JIPMER, Puducherry
('22222222-2222-2222-2222-222222222212', 2024, 'JIPMER, Puducherry', 'MBBS', 'MCC AIQ', 'All India Quota', 'General', 'Round 1', 95, 277, 708.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'JIPMER, Puducherry', 'MBBS', 'MCC AIQ', 'All India Quota', 'OBC', 'Round 1', 290, 592, 698.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),

-- King George''s Medical University (KGMU), Lucknow
('22222222-2222-2222-2222-222222222212', 2024, 'King George''s Medical University (KGMU), Lucknow', 'MBBS', 'MCC AIQ', 'All India Quota', 'General', 'Round 1', 680, 1097, 688.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'King George''s Medical University (KGMU), Lucknow', 'MBBS', 'MCC AIQ', 'All India Quota', 'OBC', 'Round 1', 1120, 1920, 680.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),

-- Seth GS Medical College, Mumbai
('22222222-2222-2222-2222-222222222212', 2024, 'Seth GS Medical College, Mumbai', 'MBBS', 'MCC AIQ', 'All India Quota', 'General', 'Round 1', 320, 656, 695.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'Seth GS Medical College, Mumbai', 'MBBS', 'MCC AIQ', 'All India Quota', 'OBC', 'Round 1', 890, 1840, 682.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),

-- Maulana Azad Institute of Dental Sciences, New Delhi (BDS)
('22222222-2222-2222-2222-222222222212', 2024, 'Maulana Azad Institute of Dental Sciences (MAIDS), New Delhi', 'BDS', 'MCC AIQ', 'All India Quota', 'General', 'Round 1', 4500, 8500, 638.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),
('22222222-2222-2222-2222-222222222212', 2024, 'Maulana Azad Institute of Dental Sciences (MAIDS), New Delhi', 'BDS', 'MCC AIQ', 'All India Quota', 'OBC', 'Round 1', 9200, 14200, 622.00, 'MCC Official Allotment Archive', 'https://mcc.nic.in/', '2024-08-25'),

-- Institute of Medical Sciences (IMS BHU), Varanasi (BAMS)
('22222222-2222-2222-2222-222222222212', 2024, 'Faculty of Ayurveda, IMS BHU, Varanasi', 'BAMS', 'AACCC AIQ', 'All India Quota', 'General', 'Round 1', 18500, 28450, 588.00, 'AACCC Official AYUSH Allotment', 'https://aaccc.gov.in/', '2024-09-10');


-- 5. UPDATE EXAM UPDATES WITH VERIFIED OFFICIAL URLS
UPDATE public.exam_updates
SET 
    link_url = 'https://neet.nta.nic.in/'
WHERE slug = 'nta-neet-ug-2026-information-bulletin';

UPDATE public.exam_updates
SET 
    link_url = 'https://neet.nta.nic.in/'
WHERE slug = 'neet-ug-2026-application-form-window-active';
