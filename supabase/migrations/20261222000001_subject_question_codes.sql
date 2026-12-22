-- =============================================================================
-- Question numbers per exam subject (AP1, AC1, AB1 ...) and question reports
-- =============================================================================
-- Until now every question took the next number of one shared list (A001, A002...).
-- Each exam subject can now have its own prefix, set in Admin > Exams & Taxonomy or
-- on the upload page:
--
--   * exam_sections.question_prefix: 2 to 4 letters. One prefix belongs to one exam;
--     sections of the same exam may share it (Botany + Zoology, Tier 1 + Tier 2).
--     Single letters stay reserved for the old A/B codes.
--   * Numbers come from question_code_counters, which only goes up: a number is never
--     used twice, not even after a question is deleted or the bank is cleared.
--   * A draft that moves to another subject gets a number of that subject. From the
--     first publish on, the number is fixed for good (questions.code_locked).
--   * Existing questions keep the code they have.
--
-- Codes stay hidden from students: admin_code has no SELECT grant for anon or
-- authenticated (see 20260912_phase1_safety_and_bilingual_hardening.sql), and
-- code_locked is not granted either.
--
-- question_reports remembers where the student saw the question ("Q5 in Mock 1"),
-- because that is the only number a student knows.
-- Safe to re-run.
-- =============================================================================

-- 1. SUBJECT PREFIX -----------------------------------------------------------
ALTER TABLE public.exam_sections ADD COLUMN IF NOT EXISTS question_prefix TEXT;

ALTER TABLE public.exam_sections DROP CONSTRAINT IF EXISTS exam_sections_question_prefix_check;
ALTER TABLE public.exam_sections ADD CONSTRAINT exam_sections_question_prefix_check
  CHECK (question_prefix IS NULL OR question_prefix ~ '^[A-Z]{2,4}$');

CREATE OR REPLACE FUNCTION public.trg_check_question_prefix()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_other TEXT;
BEGIN
  NEW.question_prefix := NULLIF(upper(btrim(NEW.question_prefix)), '');
  IF NEW.question_prefix IS NULL THEN
    RETURN NEW;
  END IF;

  -- Two admins saving the same prefix at once must not both pass the check below.
  PERFORM pg_advisory_xact_lock(hashtext('question_prefix:' || NEW.question_prefix));

  SELECT e.name INTO v_other
  FROM public.exam_sections s
  JOIN public.exams e ON e.id = s.exam_id
  WHERE s.question_prefix = NEW.question_prefix
    AND s.exam_id <> NEW.exam_id
  LIMIT 1;
  IF v_other IS NOT NULL THEN
    RAISE EXCEPTION 'The number prefix % is already used by %. Choose another one.', NEW.question_prefix, v_other
      USING ERRCODE = '23505';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_check_question_prefix ON public.exam_sections;
CREATE TRIGGER trg_check_question_prefix
  BEFORE INSERT OR UPDATE OF question_prefix, exam_id ON public.exam_sections
  FOR EACH ROW EXECUTE FUNCTION public.trg_check_question_prefix();

-- 2. COUNTERS -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.question_code_counters (
  prefix TEXT PRIMARY KEY,
  last_number BIGINT NOT NULL CHECK (last_number > 0)
);
ALTER TABLE public.question_code_counters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.question_code_counters FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.next_question_code(p_prefix TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_number BIGINT;
BEGIN
  IF p_prefix IS NULL THEN
    RETURN public.format_question_admin_code(nextval('public.question_admin_code_seq'));
  END IF;
  INSERT INTO public.question_code_counters AS c (prefix, last_number)
  VALUES (p_prefix, 1)
  ON CONFLICT (prefix) DO UPDATE SET last_number = c.last_number + 1
  RETURNING last_number INTO v_number;
  RETURN p_prefix || v_number::TEXT;
END;
$$;
REVOKE ALL ON FUNCTION public.next_question_code(TEXT) FROM PUBLIC, anon, authenticated;

-- 3. ASSIGNING NUMBERS ----------------------------------------------------------
-- Everything that is already in the bank keeps its code.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'questions' AND column_name = 'code_locked'
  ) THEN
    ALTER TABLE public.questions ADD COLUMN code_locked BOOLEAN NOT NULL DEFAULT true;
    ALTER TABLE public.questions ALTER COLUMN code_locked SET DEFAULT false;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.trg_assign_question_admin_code()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prefix TEXT;
BEGIN
  SELECT s.question_prefix INTO v_prefix FROM public.exam_sections s WHERE s.id = NEW.section_id;
  -- Always overwrites a code sent by the client
  NEW.admin_code := public.next_question_code(v_prefix);
  NEW.code_locked := (NEW.status = 'published');
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_reissue_question_code()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prefix TEXT;
BEGIN
  IF NOT OLD.code_locked THEN
    SELECT s.question_prefix INTO v_prefix FROM public.exam_sections s WHERE s.id = NEW.section_id;
    IF NEW.admin_code !~ ('^' || COALESCE(v_prefix, 'A') || '[0-9]+$') THEN
      NEW.admin_code := public.next_question_code(v_prefix);
    END IF;
  END IF;
  NEW.code_locked := OLD.code_locked OR NEW.status = 'published';
  RETURN NEW;
END;
$$;

-- Triggers of one kind run in name order: trg_guard_questions_admin_code, which refuses
-- codes changed by a client, runs before this one.
DROP TRIGGER IF EXISTS trg_reissue_question_code_on_update ON public.questions;
CREATE TRIGGER trg_reissue_question_code_on_update
  BEFORE UPDATE ON public.questions
  FOR EACH ROW EXECUTE FUNCTION public.trg_reissue_question_code();

-- 4. NEET: AP, AC, AB -----------------------------------------------------------
UPDATE public.exam_sections s
SET question_prefix = p.prefix
FROM public.exams e,
     (VALUES ('physics', 'AP'), ('chemistry', 'AC'), ('biology', 'AB'), ('botany', 'AB'), ('zoology', 'AB'))
       AS p(subject, prefix)
WHERE s.exam_id = e.id
  AND e.slug = 'neet'
  AND lower(btrim(s.name)) = p.subject
  AND s.question_prefix IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.exam_sections o WHERE o.question_prefix = p.prefix AND o.exam_id <> e.id
  );

-- 5. WHERE A REPORTED QUESTION WAS SEEN -------------------------------------------
ALTER TABLE public.question_reports
  ADD COLUMN IF NOT EXISTS seen_in TEXT,
  ADD COLUMN IF NOT EXISTS seen_position INT;

CREATE INDEX IF NOT EXISTS idx_question_reports_status_created
  ON public.question_reports (status, created_at DESC);
