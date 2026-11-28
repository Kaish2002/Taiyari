-- ==============================================================================
-- Migration: 2026112904_restrict_question_answer_confidentiality.sql
-- Issue ID: TB-SEC-P0-005
-- Purpose:
--   Revoke direct SELECT on correct_option, explanation, explanation_hi,
--   explanation_image_path, and ai_confidence from anon and authenticated roles.
--   Active CBT attempts receive sanitized questions via get_attempt_questions()
--   and post-submission review via submit_test_attempt() / get_attempt_questions().
-- ==============================================================================

BEGIN;

REVOKE SELECT (
  correct_option,
  explanation,
  explanation_hi,
  explanation_image_path,
  ai_confidence
) ON public.questions FROM anon, authenticated;

COMMIT;
