-- ==============================================================================
-- 20260911_admin_codes_and_bilingual_questions.sql
-- Phase 1 Admin Enhancement:
-- 1. Permanent internal Admin Question Codes (A001 -> A1000+)
-- 2. Permanent internal Admin PYQ Paper Codes (B001 -> B1000+)
-- 3. Dual-Language Question Representation (English + Hindi)
-- 4. Unconditional Trigger-Enforced Sequence Generation & Immutability Guards
-- 5. Translation Status Derivation View
-- ==============================================================================

-- 1. CREATE SEQUENCES
CREATE SEQUENCE IF NOT EXISTS public.question_admin_code_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.pyq_paper_admin_code_seq START WITH 1 INCREMENT BY 1;

-- 2. CREATE IMMUTABLE CODE FORMATTING FUNCTIONS (LPAD < 1000, raw expansion >= 1000)
CREATE OR REPLACE FUNCTION public.format_question_admin_code(val BIGINT)
RETURNS TEXT AS $$
BEGIN
  IF val < 1000 THEN
    RETURN 'A' || lpad(val::text, 3, '0');
  ELSE
    RETURN 'A' || val::text;
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION public.format_pyq_paper_admin_code(val BIGINT)
RETURNS TEXT AS $$
BEGIN
  IF val < 1000 THEN
    RETURN 'B' || lpad(val::text, 3, '0');
  ELSE
    RETURN 'B' || val::text;
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 3. ADD BILINGUAL AND ADMIN CODE COLUMNS
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS admin_code TEXT,
  ADD COLUMN IF NOT EXISTS question_text_hi TEXT,
  ADD COLUMN IF NOT EXISTS explanation_hi TEXT;

ALTER TABLE public.question_options
  ADD COLUMN IF NOT EXISTS option_text_hi TEXT;

ALTER TABLE public.pyq_papers
  ADD COLUMN IF NOT EXISTS admin_code TEXT;

-- 4. DETERMINISTIC BACKFILL FOR EXISTING QUESTIONS
DO $$
DECLARE
  v_max_val BIGINT := 0;
BEGIN
  WITH ranked_questions AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY created_at ASC, id ASC) as rn
    FROM public.questions
    WHERE admin_code IS NULL
  )
  UPDATE public.questions q
  SET admin_code = public.format_question_admin_code(rq.rn)
  FROM ranked_questions rq
  WHERE q.id = rq.id;

  SELECT COALESCE(MAX(
    CASE
      WHEN admin_code ~ '^A[0-9]+$' THEN SUBSTRING(admin_code FROM 2)::BIGINT
      ELSE 0
    END
  ), 0) INTO v_max_val FROM public.questions;

  IF v_max_val > 0 THEN
    PERFORM setval('public.question_admin_code_seq', v_max_val, true);
  ELSE
    PERFORM setval('public.question_admin_code_seq', 1, false);
  END IF;
END $$;

-- 5. DETERMINISTIC BACKFILL FOR EXISTING PYQ PAPERS
DO $$
DECLARE
  v_max_val BIGINT := 0;
BEGIN
  WITH ranked_papers AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY created_at ASC, id ASC) as rn
    FROM public.pyq_papers
    WHERE admin_code IS NULL
  )
  UPDATE public.pyq_papers p
  SET admin_code = public.format_pyq_paper_admin_code(rp.rn)
  FROM ranked_papers rp
  WHERE p.id = rp.id;

  SELECT COALESCE(MAX(
    CASE
      WHEN admin_code ~ '^B[0-9]+$' THEN SUBSTRING(admin_code FROM 2)::BIGINT
      ELSE 0
    END
  ), 0) INTO v_max_val FROM public.pyq_papers;

  IF v_max_val > 0 THEN
    PERFORM setval('public.pyq_paper_admin_code_seq', v_max_val, true);
  ELSE
    PERFORM setval('public.pyq_paper_admin_code_seq', 1, false);
  END IF;
END $$;

-- 6. APPLY NOT NULL CONSTRAINTS AND UNIQUE INDEXES
ALTER TABLE public.questions ALTER COLUMN admin_code SET NOT NULL;
ALTER TABLE public.pyq_papers ALTER COLUMN admin_code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_questions_admin_code ON public.questions(admin_code);
CREATE UNIQUE INDEX IF NOT EXISTS idx_pyq_papers_admin_code ON public.pyq_papers(admin_code);

-- 7. UNCONDITIONAL INSERT TRIGGERS (ALWAYS OVERWRITES ANY CLIENT SUPPLIED CODE)
CREATE OR REPLACE FUNCTION public.trg_assign_question_admin_code()
RETURNS TRIGGER AS $$
BEGIN
  NEW.admin_code := public.format_question_admin_code(nextval('public.question_admin_code_seq'));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_assign_question_admin_code_on_insert ON public.questions;
CREATE TRIGGER trg_assign_question_admin_code_on_insert
  BEFORE INSERT ON public.questions
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_assign_question_admin_code();

CREATE OR REPLACE FUNCTION public.trg_assign_pyq_paper_admin_code()
RETURNS TRIGGER AS $$
BEGIN
  NEW.admin_code := public.format_pyq_paper_admin_code(nextval('public.pyq_paper_admin_code_seq'));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_assign_pyq_paper_admin_code_on_insert ON public.pyq_papers;
CREATE TRIGGER trg_assign_pyq_paper_admin_code_on_insert
  BEFORE INSERT ON public.pyq_papers
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_assign_pyq_paper_admin_code();

-- 8. IMMUTABILITY GUARDS (PREVENTS UPDATING AN EXISTING CODE)
CREATE OR REPLACE FUNCTION public.trg_guard_admin_codes()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.admin_code IS NOT NULL AND NEW.admin_code IS DISTINCT FROM OLD.admin_code THEN
    RAISE EXCEPTION 'admin_code is system-owned and permanent. It cannot be altered (attempted to change % to %)', OLD.admin_code, NEW.admin_code;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_guard_questions_admin_code ON public.questions;
CREATE TRIGGER trg_guard_questions_admin_code
  BEFORE UPDATE ON public.questions
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_guard_admin_codes();

DROP TRIGGER IF EXISTS trg_guard_pyq_papers_admin_code ON public.pyq_papers;
CREATE TRIGGER trg_guard_pyq_papers_admin_code
  BEFORE UPDATE ON public.pyq_papers
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_guard_admin_codes();

-- 9. DERIVED TRANSLATION STATUS VIEW FOR ADMIN FILTERING
CREATE OR REPLACE VIEW public.v_admin_questions_status AS
SELECT
  q.id,
  q.admin_code,
  CASE
    WHEN (q.question_text_hi IS NOT NULL AND length(trim(q.question_text_hi)) > 0)
     AND (q.explanation_hi IS NOT NULL AND length(trim(q.explanation_hi)) > 0)
    THEN 'complete'
    WHEN (q.question_text_hi IS NOT NULL AND length(trim(q.question_text_hi)) > 0)
      OR (q.explanation_hi IS NOT NULL AND length(trim(q.explanation_hi)) > 0)
    THEN 'partial'
    ELSE 'missing'
  END AS hindi_status
FROM public.questions q;
