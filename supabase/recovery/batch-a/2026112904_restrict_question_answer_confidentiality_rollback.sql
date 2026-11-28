-- ==============================================================================
-- Rollback: 2026112904_restrict_question_answer_confidentiality_rollback.sql
-- ==============================================================================

BEGIN;

GRANT SELECT (
  correct_option,
  explanation,
  explanation_hi,
  explanation_image_path,
  ai_confidence
) ON public.questions TO anon, authenticated;

COMMIT;
