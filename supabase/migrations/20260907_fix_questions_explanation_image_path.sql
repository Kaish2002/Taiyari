-- ==============================================================================
-- 20260907_fix_questions_explanation_image_path.sql
-- Fix: Ensure explanation_image_path column exists in public.questions table.
-- Required by bulk question importer, lib/taxonomy.ts, and Question types.
-- ==============================================================================

ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS explanation_image_path TEXT;
