-- ==============================================================================
-- 20260914_exam_content_architecture_hardening.sql
-- Exam & Content Architecture Hardening:
-- 1. Origin / Source Type tracking on canonical questions
-- 2. Foreign Key protection: pyq_paper_id ON DELETE SET NULL (never cascade delete canonical questions)
-- 3. pyq_processing_jobs status constraint update ('source_removed', 'archived')
-- 4. Column-level SELECT permissions for anon/authenticated (strictly protecting admin_code)
-- 5. Performance composite indexes for exam-scoped and status queries
-- ==============================================================================

-- 1. ADD origin_type TO questions TABLE
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS origin_type VARCHAR(30) DEFAULT 'manual';

ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_origin_type_check;
ALTER TABLE public.questions ADD CONSTRAINT questions_origin_type_check
  CHECK (origin_type IN ('manual', 'pyq', 'mock', 'practice_set', 'imported'));

-- Deterministic backfill for origin_type
UPDATE public.questions
SET origin_type = 'pyq'
WHERE (is_pyq = true OR pyq_paper_id IS NOT NULL OR job_id IS NOT NULL)
  AND (origin_type IS NULL OR origin_type = 'manual');

UPDATE public.questions
SET origin_type = 'imported'
WHERE (source ILIKE '%import%' OR source ILIKE '%csv%' OR source ILIKE '%json%')
  AND origin_type = 'manual'
  AND pyq_paper_id IS NULL;

-- 2. HARDEN FOREIGN KEY CONSTRAINT: ON DELETE SET NULL
DO $$
DECLARE
  v_con_name text;
BEGIN
  SELECT tc.constraint_name INTO v_con_name
  FROM information_schema.table_constraints AS tc
  JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
  WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name = 'questions'
    AND kcu.column_name = 'pyq_paper_id'
  LIMIT 1;

  IF v_con_name IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.questions DROP CONSTRAINT ' || quote_ident(v_con_name);
  END IF;

  ALTER TABLE public.questions
    ADD CONSTRAINT questions_pyq_paper_id_fkey
    FOREIGN KEY (pyq_paper_id) REFERENCES public.pyq_papers(id) ON DELETE SET NULL;
END $$;

-- 3. EXPAND pyq_processing_jobs STATUS CONSTRAINT
ALTER TABLE public.pyq_processing_jobs DROP CONSTRAINT IF EXISTS pyq_processing_jobs_status_check;
ALTER TABLE public.pyq_processing_jobs ADD CONSTRAINT pyq_processing_jobs_status_check
  CHECK (status IN ('uploaded', 'extracting', 'structured', 'validating', 'in_review', 'publishing', 'published', 'failed', 'source_removed', 'archived'));

-- 4. GRANT COLUMN SELECT ON origin_type (KEEPING admin_code STRICTLY REVOKED FOR ANON/AUTHENTICATED)
GRANT SELECT (origin_type) ON public.questions TO anon, authenticated;

-- 5. PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_questions_exam_status_created
  ON public.questions(exam_id, status, created_at);

CREATE INDEX IF NOT EXISTS idx_questions_origin_type
  ON public.questions(origin_type);
