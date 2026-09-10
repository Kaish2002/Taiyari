-- ==============================================================================
-- 20260915_cross_exam_container_integrity.sql
-- Database-Level Cross-Exam Integrity Hardening:
-- Enforce invariant that a question can ONLY be linked to a Mock Test or
-- Practice Set if questions.exam_id matches the container's exam_id.
-- ==============================================================================

-- 1. TRIGGER FUNCTION FOR MOCK TEST QUESTIONS
CREATE OR REPLACE FUNCTION public.trg_fn_enforce_mock_test_question_exam()
RETURNS TRIGGER AS $$
DECLARE
  v_test_exam_id UUID;
  v_question_exam_id UUID;
BEGIN
  -- Fast-path optimization: Skip validation if updating non-linkage fields
  IF TG_OP = 'UPDATE' AND NEW.test_id = OLD.test_id AND NEW.question_id = OLD.question_id THEN
    RETURN NEW;
  END IF;

  -- Fetch the container's exam_id
  SELECT exam_id INTO v_test_exam_id
  FROM public.mock_tests
  WHERE id = NEW.test_id;

  -- Fetch the question's exam_id
  SELECT exam_id INTO v_question_exam_id
  FROM public.questions
  WHERE id = NEW.question_id;

  -- Container check
  IF v_test_exam_id IS NULL THEN
    RAISE EXCEPTION 'Mock test not found or has no exam assigned.';
  END IF;

  -- Question check
  IF v_question_exam_id IS NULL THEN
    RAISE EXCEPTION 'Question not found or has no exam assigned.';
  END IF;

  -- Cross-exam mismatch check
  IF v_test_exam_id <> v_question_exam_id THEN
    RAISE EXCEPTION 'Question belongs to a different exam than the selected container.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. TRIGGER ON public.mock_test_questions
DROP TRIGGER IF EXISTS trg_guard_mock_test_questions_exam ON public.mock_test_questions;
CREATE TRIGGER trg_guard_mock_test_questions_exam
  BEFORE INSERT OR UPDATE ON public.mock_test_questions
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_enforce_mock_test_question_exam();

-- 3. TRIGGER FUNCTION FOR PRACTICE SET QUESTIONS
CREATE OR REPLACE FUNCTION public.trg_fn_enforce_practice_set_question_exam()
RETURNS TRIGGER AS $$
DECLARE
  v_set_exam_id UUID;
  v_question_exam_id UUID;
BEGIN
  -- Fast-path optimization: Skip validation if updating non-linkage fields
  IF TG_OP = 'UPDATE' AND NEW.practice_set_id = OLD.practice_set_id AND NEW.question_id = OLD.question_id THEN
    RETURN NEW;
  END IF;

  -- Fetch the container's exam_id
  SELECT exam_id INTO v_set_exam_id
  FROM public.practice_sets
  WHERE id = NEW.practice_set_id;

  -- Fetch the question's exam_id
  SELECT exam_id INTO v_question_exam_id
  FROM public.questions
  WHERE id = NEW.question_id;

  -- Container check
  IF v_set_exam_id IS NULL THEN
    RAISE EXCEPTION 'Practice set not found or has no exam assigned.';
  END IF;

  -- Question check
  IF v_question_exam_id IS NULL THEN
    RAISE EXCEPTION 'Question not found or has no exam assigned.';
  END IF;

  -- Cross-exam mismatch check
  IF v_set_exam_id <> v_question_exam_id THEN
    RAISE EXCEPTION 'Question belongs to a different exam than the selected container.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. TRIGGER ON public.practice_set_questions
DROP TRIGGER IF EXISTS trg_guard_practice_set_questions_exam ON public.practice_set_questions;
CREATE TRIGGER trg_guard_practice_set_questions_exam
  BEFORE INSERT OR UPDATE ON public.practice_set_questions
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_enforce_practice_set_question_exam();
