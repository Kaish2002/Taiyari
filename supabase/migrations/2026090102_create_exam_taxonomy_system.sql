-- ==============================================================================
-- 20260901_create_exam_taxonomy_system.sql
-- Phase 1: Normalized Exam Taxonomy System (Stage -> Section -> Topic -> Subtopic)
--
-- Safely introduces:
--   1. public.exam_stages (optional exam tiers / papers / divisions)
--   2. public.exam_sections (exam-specific Subject / Section)
--   3. public.exam_topics (chapters and subtopics via recursive self-reference)
--   4. Nullable foreign keys on practice_sets, questions, study_materials
--   5. Full performance indexing and Row-Level Security (RLS) policies
--
-- Non-destructive: Existing subjects, topics, exam_subjects, and legacy foreign
-- keys (subject_id, topic_id) are completely preserved for backward compatibility.
-- ==============================================================================

-- 1. EXAM_STAGES (Tiers, Papers, or Stages where applicable, e.g. Tier 1, Prelims GS 1)
CREATE TABLE IF NOT EXISTS public.exam_stages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT,
    description TEXT,
    display_order INTEGER NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_exam_stages_exam_name UNIQUE(exam_id, name)
);

-- 2. EXAM_SECTIONS (Exam-specific Subject / Section, optionally scoped to stage)
CREATE TABLE IF NOT EXISTS public.exam_sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
    stage_id UUID REFERENCES public.exam_stages(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    short_code TEXT,
    display_order INTEGER NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_exam_sections_exam_stage_slug UNIQUE NULLS NOT DISTINCT (exam_id, stage_id, slug)
);

-- 3. EXAM_TOPICS (Chapters and Subtopics via self-referencing parent_topic_id)
CREATE TABLE IF NOT EXISTS public.exam_topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID NOT NULL REFERENCES public.exam_sections(id) ON DELETE CASCADE,
    parent_topic_id UUID REFERENCES public.exam_topics(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    description TEXT,
    display_order INTEGER NOT NULL DEFAULT 1,
    is_high_yield BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_exam_topics_section_parent_slug UNIQUE NULLS NOT DISTINCT (section_id, parent_topic_id, slug)
);

-- 4. ADD NULLABLE REFERENCES TO EXISTING CONTENT TABLES
-- practice_sets
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'practice_sets' AND column_name = 'section_id'
    ) THEN
        ALTER TABLE public.practice_sets 
            ADD COLUMN section_id UUID REFERENCES public.exam_sections(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'practice_sets' AND column_name = 'exam_topic_id'
    ) THEN
        ALTER TABLE public.practice_sets 
            ADD COLUMN exam_topic_id UUID REFERENCES public.exam_topics(id) ON DELETE SET NULL;
    END IF;
END $$;

-- questions
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'questions' AND column_name = 'section_id'
    ) THEN
        ALTER TABLE public.questions 
            ADD COLUMN section_id UUID REFERENCES public.exam_sections(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'questions' AND column_name = 'exam_topic_id'
    ) THEN
        ALTER TABLE public.questions 
            ADD COLUMN exam_topic_id UUID REFERENCES public.exam_topics(id) ON DELETE SET NULL;
    END IF;
END $$;

-- study_materials
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'study_materials' AND column_name = 'section_id'
    ) THEN
        ALTER TABLE public.study_materials 
            ADD COLUMN section_id UUID REFERENCES public.exam_sections(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'study_materials' AND column_name = 'exam_topic_id'
    ) THEN
        ALTER TABLE public.study_materials 
            ADD COLUMN exam_topic_id UUID REFERENCES public.exam_topics(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 5. PERFORMANCE & LOOKUP INDEXES
CREATE INDEX IF NOT EXISTS idx_exam_stages_exam_id ON public.exam_stages(exam_id);
CREATE INDEX IF NOT EXISTS idx_exam_stages_order ON public.exam_stages(exam_id, display_order);

CREATE INDEX IF NOT EXISTS idx_exam_sections_exam_id ON public.exam_sections(exam_id);
CREATE INDEX IF NOT EXISTS idx_exam_sections_stage_id ON public.exam_sections(stage_id);
CREATE INDEX IF NOT EXISTS idx_exam_sections_order ON public.exam_sections(exam_id, display_order);

CREATE INDEX IF NOT EXISTS idx_exam_topics_section_id ON public.exam_topics(section_id);
CREATE INDEX IF NOT EXISTS idx_exam_topics_parent_topic_id ON public.exam_topics(parent_topic_id);
CREATE INDEX IF NOT EXISTS idx_exam_topics_order ON public.exam_topics(section_id, display_order);

CREATE INDEX IF NOT EXISTS idx_practice_sets_section_id ON public.practice_sets(section_id);
CREATE INDEX IF NOT EXISTS idx_practice_sets_exam_topic_id ON public.practice_sets(exam_topic_id);

CREATE INDEX IF NOT EXISTS idx_questions_section_id ON public.questions(section_id);
CREATE INDEX IF NOT EXISTS idx_questions_exam_topic_id ON public.questions(exam_topic_id);

CREATE INDEX IF NOT EXISTS idx_study_materials_section_id ON public.study_materials(section_id);
CREATE INDEX IF NOT EXISTS idx_study_materials_exam_topic_id ON public.study_materials(exam_topic_id);

-- 6. PERMISSIONS & ROW LEVEL SECURITY (RLS) POLICIES
GRANT SELECT ON public.exam_stages TO authenticated, anon;
GRANT SELECT ON public.exam_sections TO authenticated, anon;
GRANT SELECT ON public.exam_topics TO authenticated, anon;

GRANT ALL ON public.exam_stages TO authenticated;
GRANT ALL ON public.exam_sections TO authenticated;
GRANT ALL ON public.exam_topics TO authenticated;

ALTER TABLE public.exam_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_topics ENABLE ROW LEVEL SECURITY;

-- exam_stages RLS
DROP POLICY IF EXISTS "Public read exam_stages" ON public.exam_stages;
CREATE POLICY "Public read exam_stages" ON public.exam_stages
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin manage exam_stages" ON public.exam_stages;
CREATE POLICY "Admin manage exam_stages" ON public.exam_stages
    FOR ALL TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));

-- exam_sections RLS
DROP POLICY IF EXISTS "Public read exam_sections" ON public.exam_sections;
CREATE POLICY "Public read exam_sections" ON public.exam_sections
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin manage exam_sections" ON public.exam_sections;
CREATE POLICY "Admin manage exam_sections" ON public.exam_sections
    FOR ALL TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));

-- exam_topics RLS
DROP POLICY IF EXISTS "Public read exam_topics" ON public.exam_topics;
CREATE POLICY "Public read exam_topics" ON public.exam_topics
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin manage exam_topics" ON public.exam_topics;
CREATE POLICY "Admin manage exam_topics" ON public.exam_topics
    FOR ALL TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));
