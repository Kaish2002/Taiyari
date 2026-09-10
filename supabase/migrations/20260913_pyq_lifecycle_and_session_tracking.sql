-- ==============================================================================
-- 20260913_pyq_lifecycle_and_session_tracking.sql
-- PYQ Lifecycle & Session Tracking Hardening:
-- 1. Add session-tracking columns (job_id, pyq_paper_id) across tables
-- 2. Add explicit source removal flags (is_source_removed, source_removed_at)
-- 3. Add archival flags (is_archived, archived_at)
-- 4. Create performance indexes for session lookups and filter views
-- 5. Deterministic backfill linking existing regression jobs, papers, and questions
-- ==============================================================================

-- 1. ENHANCE pyq_processing_jobs
ALTER TABLE public.pyq_processing_jobs
  ADD COLUMN IF NOT EXISTS is_source_removed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS source_removed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS pyq_paper_id UUID REFERENCES public.pyq_papers(id) ON DELETE SET NULL;

-- 2. ENHANCE pyq_papers
ALTER TABLE public.pyq_papers
  ADD COLUMN IF NOT EXISTS job_id UUID REFERENCES public.pyq_processing_jobs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

-- 3. ENHANCE questions
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS job_id UUID REFERENCES public.pyq_processing_jobs(id) ON DELETE SET NULL;

-- 4. CREATE INDEXES
CREATE INDEX IF NOT EXISTS idx_pyq_processing_jobs_lifecycle 
  ON public.pyq_processing_jobs(is_source_removed, is_archived, status);

CREATE INDEX IF NOT EXISTS idx_pyq_papers_job 
  ON public.pyq_papers(job_id);

CREATE INDEX IF NOT EXISTS idx_questions_job 
  ON public.questions(job_id);

CREATE INDEX IF NOT EXISTS idx_questions_pyq_paper_status 
  ON public.questions(pyq_paper_id, status);

-- 5. DETERMINISTIC BACKFILL FOR EXISTING REFERENCE RECORDS
-- Link existing paper and job
DO $$
DECLARE
  v_job RECORD;
  v_paper RECORD;
BEGIN
  -- For each job that has a matching paper by pdf_storage_path or exam_id+year+tier+shift
  FOR v_job IN 
    SELECT id, exam_id, year, tier, shift, pdf_storage_path, error_message 
    FROM public.pyq_processing_jobs
  LOOP
    SELECT id INTO v_paper
    FROM public.pyq_papers
    WHERE (pdf_storage_path IS NOT NULL AND pdf_storage_path = v_job.pdf_storage_path)
       OR (exam_id = v_job.exam_id AND year = v_job.year AND tier = v_job.tier AND shift = v_job.shift)
    LIMIT 1;

    IF v_paper.id IS NOT NULL THEN
      UPDATE public.pyq_processing_jobs
      SET pyq_paper_id = v_paper.id,
          is_source_removed = CASE 
            WHEN error_message ILIKE '%Source document removed%' THEN TRUE 
            ELSE is_source_removed 
          END,
          source_removed_at = CASE 
            WHEN error_message ILIKE '%Source document removed%' AND source_removed_at IS NULL THEN updated_at
            ELSE source_removed_at
          END
      WHERE id = v_job.id;

      UPDATE public.pyq_papers
      SET job_id = v_job.id
      WHERE id = v_paper.id AND job_id IS NULL;

      UPDATE public.questions
      SET job_id = v_job.id
      WHERE pyq_paper_id = v_paper.id AND job_id IS NULL;
    END IF;
  END LOOP;
END $$;
