-- ==============================================================================
-- 20260921_clean_and_expand_exam_architecture.sql
-- Transactional Migration: Clean + Expand TaiyariBook Exam Architecture
-- ==============================================================================

DO $$
BEGIN

  -- 1. SCHEMA ENHANCEMENTS ON public.exams
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'exams' AND column_name = 'status'
  ) THEN
    ALTER TABLE public.exams 
      ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'active';
  END IF;

  ALTER TABLE public.exams DROP CONSTRAINT IF EXISTS exams_status_check;
  ALTER TABLE public.exams ADD CONSTRAINT exams_status_check
    CHECK (status IN ('active', 'coming_soon', 'inactive'));

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'exams' AND column_name = 'display_order'
  ) THEN
    ALTER TABLE public.exams 
      ADD COLUMN display_order INT NOT NULL DEFAULT 100;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'exams' AND column_name = 'conducting_body'
  ) THEN
    ALTER TABLE public.exams 
      ADD COLUMN conducting_body TEXT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'exams' AND column_name = 'state'
  ) THEN
    ALTER TABLE public.exams 
      ADD COLUMN state TEXT DEFAULT 'National';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'exams' AND column_name = 'exam_level'
  ) THEN
    ALTER TABLE public.exams 
      ADD COLUMN exam_level TEXT DEFAULT 'National';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'exams' AND column_name = 'secondary_category_ids'
  ) THEN
    ALTER TABLE public.exams 
      ADD COLUMN secondary_category_ids UUID[] DEFAULT '{}';
  END IF;

  -- Performance index on status & category
  CREATE INDEX IF NOT EXISTS idx_exams_status ON public.exams(status);
  CREATE INDEX IF NOT EXISTS idx_exams_state ON public.exams(state);
  CREATE INDEX IF NOT EXISTS idx_exams_secondary_cats ON public.exams USING GIN (secondary_category_ids);

  -- 2. FIX BPSC SLUG AND STATUS
  UPDATE public.exams
  SET 
    slug = 'bpsc',
    name = 'BPSC Combined Competitive Examination (CCE)',
    short_code = 'BPSC',
    description = 'Bihar Public Service Commission Combined Competitive Examination for recruitment to Bihar Administrative Service (SDO), Bihar Police Service (DSP), and State Revenue Officers.',
    eligibility = 'Graduate Degree from a recognized University in any discipline. Age limit: 20/21/22 to 37 years (General Male) with category relaxations.',
    selection_process = 'Three-stage selection: 1. Preliminary Examination (Objective - 150 Marks), 2. Main Examination (Written - 900 Marks), 3. Interview / Personality Test (120 Marks).',
    conducting_body = 'BPSC (Bihar Public Service Commission)',
    state = 'Bihar',
    exam_level = 'State Civil Services',
    display_order = 1,
    status = 'active',
    active = true,
    updated_at = NOW()
  WHERE id = '89a5cbf0-c5e1-40a4-b7f6-27ca4b6a7f4b' OR slug = 'state-govt';

  -- 3. SAFELY DECOMMISSION REDUNDANT SSC UMBRELLA RECORD
  -- Re-assign any orphan section on exam ...2215 to SSC CGL (...2201)
  UPDATE public.exam_sections
  SET exam_id = '22222222-2222-2222-2222-222222222201'
  WHERE exam_id = '22222222-2222-2222-2222-222222222215';

  UPDATE public.exams
  SET 
    status = 'inactive',
    active = false,
    slug = 'ssc-umbrella-archived',
    updated_at = NOW()
  WHERE id = '22222222-2222-2222-2222-222222222215' OR (slug = 'ssc' AND id <> '22222222-2222-2222-2222-222222222201');

  -- Update existing core active exams with proper metadata & conducting bodies
  UPDATE public.exams SET conducting_body = 'SSC (Staff Selection Commission)', exam_level = 'Graduate', state = 'National', display_order = 1, status = 'active' WHERE slug = 'ssc-cgl';
  UPDATE public.exams SET conducting_body = 'SSC (Staff Selection Commission)', exam_level = 'Higher Secondary (10+2)', state = 'National', display_order = 2, status = 'active' WHERE slug = 'ssc-chsl';
  UPDATE public.exams SET conducting_body = 'UPSC (Union Public Service Commission)', exam_level = 'National Civil Services', state = 'National', display_order = 1, status = 'active' WHERE slug = 'upsc';
  UPDATE public.exams SET conducting_body = 'NTA (National Testing Agency)', exam_level = 'Undergraduate Medical', state = 'National', display_order = 1, status = 'active' WHERE slug = 'neet';
  UPDATE public.exams SET conducting_body = 'NTA (National Testing Agency)', exam_level = 'Undergraduate Central Universities', state = 'National', display_order = 1, status = 'active' WHERE slug = 'cuet';
  UPDATE public.exams SET conducting_body = 'RRB (Railway Recruitment Boards)', exam_level = 'National Railway', state = 'National', display_order = 1, status = 'active' WHERE slug = 'rrb-ntpc';
  UPDATE public.exams SET conducting_body = 'IBPS (Institute of Banking Personnel Selection)', exam_level = 'Banking Probationary Officer', state = 'National', display_order = 1, status = 'active' WHERE slug = 'ibps-po';
  UPDATE public.exams SET conducting_body = 'SBI (State Bank of India)', exam_level = 'Banking Probationary Officer', state = 'National', display_order = 2, status = 'active' WHERE slug = 'sbi-po';
  UPDATE public.exams SET conducting_body = 'CBSE (Central Board of Secondary Education)', exam_level = 'Teacher Eligibility', state = 'National', display_order = 1, status = 'active' WHERE slug = 'ctet';

END $$;
