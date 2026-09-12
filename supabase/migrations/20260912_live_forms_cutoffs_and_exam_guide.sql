-- ==============================================================================
-- Migration: Live Government Forms Cutoff Trends & Complete Exam Guide
-- Adds structured cutoff_datasets and exam_guide support to public.live_forms
-- Safe, idempotent DDL without mock/synthetic seed data
-- ==============================================================================

-- 1. ADD COLUMNS TO LIVE_FORMS TABLE
ALTER TABLE public.live_forms
    ADD COLUMN IF NOT EXISTS cutoff_datasets JSONB DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS exam_guide JSONB DEFAULT NULL;

-- 2. CREATE GIN INDEXES FOR FAST JSONB LOOKUPS
CREATE INDEX IF NOT EXISTS idx_live_forms_cutoff_datasets ON public.live_forms USING gin (cutoff_datasets);
CREATE INDEX IF NOT EXISTS idx_live_forms_exam_guide ON public.live_forms USING gin (exam_guide);
