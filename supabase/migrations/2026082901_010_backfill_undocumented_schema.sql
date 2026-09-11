-- ==============================================================================
-- 20260829_010_backfill_undocumented_schema.sql
-- Backfill 4 undocumented tables referenced in application code and seed files.
-- All DDL uses IF NOT EXISTS so this migration is safe on both empty and existing DBs.
-- ==============================================================================

-- 1. EXAM_SUBJECTS (Bridge table between exams and subjects)
CREATE TABLE IF NOT EXISTS public.exam_subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    weightage_marks INT DEFAULT 0,
    questions_count INT DEFAULT 0,
    display_order INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(exam_id, subject_id)
);

CREATE INDEX IF NOT EXISTS idx_exam_subjects_exam_id ON public.exam_subjects(exam_id);
CREATE INDEX IF NOT EXISTS idx_exam_subjects_subject_id ON public.exam_subjects(subject_id);

ALTER TABLE public.exam_subjects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all" ON public.exam_subjects;
DROP POLICY IF EXISTS "Allow public read exam_subjects" ON public.exam_subjects;
DROP POLICY IF EXISTS "Allow write for all on exam_subjects" ON public.exam_subjects;
DROP POLICY IF EXISTS "Public read exam_subjects" ON public.exam_subjects;
DROP POLICY IF EXISTS "Admin manage exam_subjects" ON public.exam_subjects;

CREATE POLICY "Public read exam_subjects" ON public.exam_subjects
    FOR SELECT USING (true);

CREATE POLICY "Admin manage exam_subjects" ON public.exam_subjects
    FOR ALL TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));


-- 2. PRACTICE_SETS (Subject / topic-wise practice drills)
CREATE TABLE IF NOT EXISTS public.practice_sets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    exam_id UUID REFERENCES public.exams(id) ON DELETE SET NULL,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
    difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'moderate', 'hard')),
    set_number INT DEFAULT 1,
    total_questions INT DEFAULT 10,
    duration_minutes INT DEFAULT 15,
    marks_per_question NUMERIC(4,2) DEFAULT 2.0,
    negative_marks NUMERIC(4,2) DEFAULT 0.5,
    total_marks NUMERIC(6,2) DEFAULT 20.0,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_practice_sets_exam ON public.practice_sets(exam_id);
CREATE INDEX IF NOT EXISTS idx_practice_sets_subject ON public.practice_sets(subject_id);
CREATE INDEX IF NOT EXISTS idx_practice_sets_topic ON public.practice_sets(topic_id);
CREATE INDEX IF NOT EXISTS idx_practice_sets_status ON public.practice_sets(status);

ALTER TABLE public.practice_sets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all" ON public.practice_sets;
DROP POLICY IF EXISTS "Allow public read practice_sets" ON public.practice_sets;
DROP POLICY IF EXISTS "Allow write for all on practice_sets" ON public.practice_sets;
DROP POLICY IF EXISTS "Public read published practice_sets" ON public.practice_sets;
DROP POLICY IF EXISTS "Admin manage practice_sets" ON public.practice_sets;

CREATE POLICY "Public read published practice_sets" ON public.practice_sets
    FOR SELECT USING (status = 'published' OR public.is_admin(auth.uid()));

CREATE POLICY "Admin manage practice_sets" ON public.practice_sets
    FOR ALL TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));


-- 3. PRACTICE_SET_QUESTIONS (Association between practice sets and questions)
CREATE TABLE IF NOT EXISTS public.practice_set_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    practice_set_id UUID NOT NULL REFERENCES public.practice_sets(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    question_order INT NOT NULL DEFAULT 1,
    marks NUMERIC(4,2) DEFAULT 2.0,
    negative_marks NUMERIC(4,2) DEFAULT 0.5,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(practice_set_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_practice_set_questions_set_id ON public.practice_set_questions(practice_set_id);
CREATE INDEX IF NOT EXISTS idx_practice_set_questions_question_id ON public.practice_set_questions(question_id);

ALTER TABLE public.practice_set_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all" ON public.practice_set_questions;
DROP POLICY IF EXISTS "Allow public read practice_set_questions" ON public.practice_set_questions;
DROP POLICY IF EXISTS "Allow write for all on practice_set_questions" ON public.practice_set_questions;
DROP POLICY IF EXISTS "Public read practice_set_questions" ON public.practice_set_questions;
DROP POLICY IF EXISTS "Admin manage practice_set_questions" ON public.practice_set_questions;

CREATE POLICY "Public read practice_set_questions" ON public.practice_set_questions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.practice_sets ps 
            WHERE ps.id = practice_set_questions.practice_set_id 
              AND (ps.status = 'published' OR public.is_admin(auth.uid()))
        )
    );

CREATE POLICY "Admin manage practice_set_questions" ON public.practice_set_questions
    FOR ALL TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));


-- 4. CURRENT_AFFAIRS_DAYS (Daily capsule packages with video, pdf, highlights)
CREATE TABLE IF NOT EXISTS public.current_affairs_days (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date DATE NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT,
    video_url TEXT,
    video_thumbnail TEXT,
    video_duration VARCHAR(50) DEFAULT '22 min',
    pdf_url TEXT,
    source TEXT NOT NULL DEFAULT 'PIB New Delhi',
    downloads_count INT NOT NULL DEFAULT 0,
    language VARCHAR(50) DEFAULT 'English & Hindi',
    file_size_bytes BIGINT DEFAULT 3355443,
    video_available BOOLEAN NOT NULL DEFAULT FALSE,
    pdf_available BOOLEAN NOT NULL DEFAULT FALSE,
    quiz_available BOOLEAN NOT NULL DEFAULT FALSE,
    highlights JSONB DEFAULT '[]'::jsonb,
    quick_revision_facts JSONB DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
    published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_current_affairs_days_date ON public.current_affairs_days(date DESC);

ALTER TABLE public.current_affairs_days ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all" ON public.current_affairs_days;
DROP POLICY IF EXISTS "Allow public read current_affairs_days" ON public.current_affairs_days;
DROP POLICY IF EXISTS "Allow write for all on current_affairs_days" ON public.current_affairs_days;
DROP POLICY IF EXISTS "Public read published current_affairs_days" ON public.current_affairs_days;
DROP POLICY IF EXISTS "Admin manage current_affairs_days" ON public.current_affairs_days;

CREATE POLICY "Public read published current_affairs_days" ON public.current_affairs_days
    FOR SELECT USING (published = true OR status = 'published' OR public.is_admin(auth.uid()));

CREATE POLICY "Admin manage current_affairs_days" ON public.current_affairs_days
    FOR ALL TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));
