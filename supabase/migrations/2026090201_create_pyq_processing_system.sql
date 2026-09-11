-- ==============================================================================
-- 20260902_create_pyq_processing_system.sql
-- PYQ Processing Engine: Jobs, Enhancements, and Validation Schema
-- ==============================================================================

-- 1. PYQ PROCESSING JOBS TABLE
CREATE TABLE IF NOT EXISTS public.pyq_processing_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    exam_id UUID REFERENCES public.exams(id) ON DELETE CASCADE,
    year INT NOT NULL,
    tier VARCHAR(50) DEFAULT 'Tier 1',
    exam_date VARCHAR(50),
    shift VARCHAR(50) DEFAULT 'Shift 1',
    pdf_filename TEXT NOT NULL,
    pdf_storage_path TEXT NOT NULL,
    storage_bucket VARCHAR(50) NOT NULL DEFAULT 'documents',
    raw_extracted_text TEXT,
    structured_questions JSONB NOT NULL DEFAULT '[]'::jsonb,
    validation_report JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(30) NOT NULL DEFAULT 'uploaded' 
        CHECK (status IN ('uploaded', 'extracting', 'structured', 'validating', 'in_review', 'published', 'failed')),
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pyq_processing_jobs_exam ON public.pyq_processing_jobs(exam_id, year);
CREATE INDEX IF NOT EXISTS idx_pyq_processing_jobs_status ON public.pyq_processing_jobs(status);

-- 2. ENHANCE PYQ_PAPERS TABLE
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'pyq_papers' AND column_name = 'exam_stage_id'
    ) THEN
        ALTER TABLE public.pyq_papers 
            ADD COLUMN exam_stage_id UUID REFERENCES public.exam_stages(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'pyq_papers' AND column_name = 'exam_date'
    ) THEN
        ALTER TABLE public.pyq_papers 
            ADD COLUMN exam_date VARCHAR(50);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'pyq_papers' AND column_name = 'total_questions'
    ) THEN
        ALTER TABLE public.pyq_papers 
            ADD COLUMN total_questions INT DEFAULT 0;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'pyq_papers' AND column_name = 'total_marks'
    ) THEN
        ALTER TABLE public.pyq_papers 
            ADD COLUMN total_marks NUMERIC(6,2) DEFAULT 200.00;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'pyq_papers' AND column_name = 'duration_minutes'
    ) THEN
        ALTER TABLE public.pyq_papers 
            ADD COLUMN duration_minutes INT DEFAULT 60;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'pyq_papers' AND column_name = 'status'
    ) THEN
        ALTER TABLE public.pyq_papers 
            ADD COLUMN status VARCHAR(20) DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived'));
    END IF;
END $$;

-- 3. ENHANCE QUESTIONS TABLE FOR PYQ SOURCE TRACKING
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'questions' AND column_name = 'pyq_paper_id'
    ) THEN
        ALTER TABLE public.questions 
            ADD COLUMN pyq_paper_id UUID REFERENCES public.pyq_papers(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'questions' AND column_name = 'question_number'
    ) THEN
        ALTER TABLE public.questions 
            ADD COLUMN question_number INT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'questions' AND column_name = 'source_page'
    ) THEN
        ALTER TABLE public.questions 
            ADD COLUMN source_page INT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'questions' AND column_name = 'ai_confidence'
    ) THEN
        ALTER TABLE public.questions 
            ADD COLUMN ai_confidence NUMERIC(3,2) DEFAULT 1.00;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'questions' AND column_name = 'requires_review'
    ) THEN
        ALTER TABLE public.questions 
            ADD COLUMN requires_review BOOLEAN DEFAULT FALSE;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_questions_pyq_paper ON public.questions(pyq_paper_id, question_number);

-- 4. RLS POLICIES FOR PYQ PROCESSING JOBS
ALTER TABLE public.pyq_processing_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage PYQ processing jobs" ON public.pyq_processing_jobs;
CREATE POLICY "Admins manage PYQ processing jobs" ON public.pyq_processing_jobs
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );
