-- ==============================================================================
-- 20260901_exam_taxonomy_integrity_constraints.sql
-- Taxonomy Relational Integrity Hardening
--
-- 1. Enforce exam_sections.exam_id = exam_stages.exam_id when stage_id IS NOT NULL:
--    Uses a composite foreign key (stage_id, exam_id) -> exam_stages(id, exam_id)
--    with ON DELETE SET NULL (stage_id).
--
-- 2. Enforce that child topics and parent topics share the exact same section_id:
--    Uses a composite self-referencing foreign key
--    (parent_topic_id, section_id) -> exam_topics(id, section_id)
--    with ON DELETE CASCADE.
--
-- 3. Enforce that a topic cannot be its own parent:
--    CHECK (parent_topic_id IS NULL OR parent_topic_id <> id).
-- ==============================================================================

-- 1. EXAM_STAGES & EXAM_SECTIONS INTEGRITY
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uq_exam_stages_id_exam'
    ) THEN
        ALTER TABLE public.exam_stages
            ADD CONSTRAINT uq_exam_stages_id_exam UNIQUE (id, exam_id);
    END IF;

    IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'exam_sections_stage_id_fkey'
    ) THEN
        ALTER TABLE public.exam_sections
            DROP CONSTRAINT exam_sections_stage_id_fkey;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_exam_sections_stage_exam'
    ) THEN
        ALTER TABLE public.exam_sections
            ADD CONSTRAINT fk_exam_sections_stage_exam 
                FOREIGN KEY (stage_id, exam_id) 
                REFERENCES public.exam_stages(id, exam_id) 
                ON DELETE SET NULL (stage_id);
    END IF;
END $$;

-- 2. EXAM_TOPICS HIERARCHY & SELF-PARENTING INTEGRITY
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uq_exam_topics_id_section'
    ) THEN
        ALTER TABLE public.exam_topics
            ADD CONSTRAINT uq_exam_topics_id_section UNIQUE (id, section_id);
    END IF;

    IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'exam_topics_parent_topic_id_fkey'
    ) THEN
        ALTER TABLE public.exam_topics
            DROP CONSTRAINT exam_topics_parent_topic_id_fkey;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_exam_topics_parent_section'
    ) THEN
        ALTER TABLE public.exam_topics
            ADD CONSTRAINT fk_exam_topics_parent_section 
                FOREIGN KEY (parent_topic_id, section_id) 
                REFERENCES public.exam_topics(id, section_id) 
                ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_exam_topics_no_self_parent'
    ) THEN
        ALTER TABLE public.exam_topics
            ADD CONSTRAINT chk_exam_topics_no_self_parent 
                CHECK (parent_topic_id IS NULL OR parent_topic_id <> id);
    END IF;
END $$;
