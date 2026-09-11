-- ============================================================================
-- MIGRATION: 20260917_reconcile_question_sections.sql
-- PURPOSE: Deterministically reconcile question sections for unclassified
--          and PYQ-imported questions so that they are discoverable in Student
--          Practice and Question Bank.
-- ============================================================================

-- 1. Create a helper function to resolve section for questions based on job structured data or positional mapping
CREATE OR REPLACE FUNCTION public.reconcile_question_taxonomy()
RETURNS TABLE (
  reconciled_count INTEGER,
  details TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_updated INTEGER := 0;
  v_rec_count INTEGER := 0;
BEGIN
  -- Reconcile questions from paper '7b23a6ca-d283-4b4f-8f56-a87e9472ecfe' (SSC CGL 2025 Tier 1)
  -- Q1-25: General Intelligence & Reasoning ('baf509ed-853a-4cd7-a7a5-fb37d3da793b')
  -- Q26-50: General Awareness ('b43611ad-7079-4422-bb30-4f377ab7ddab')
  -- Q51-75: Quantitative Aptitude ('a3469879-1fa7-4289-8572-2a4343b078e2')
  -- Q76-100: English Comprehension ('adccb64d-fb1e-4ac7-b4b1-8c1578311f91')

  UPDATE public.questions
  SET section_id = 'baf509ed-853a-4cd7-a7a5-fb37d3da793b',
      updated_at = NOW()
  WHERE pyq_paper_id = '7b23a6ca-d283-4b4f-8f56-a87e9472ecfe'
    AND question_number BETWEEN 1 AND 25
    AND (section_id IS NULL OR section_id <> 'baf509ed-853a-4cd7-a7a5-fb37d3da793b');

  GET DIAGNOSTICS v_rec_count = ROW_COUNT;
  v_updated := v_updated + v_rec_count;

  UPDATE public.questions
  SET section_id = 'b43611ad-7079-4422-bb30-4f377ab7ddab',
      updated_at = NOW()
  WHERE pyq_paper_id = '7b23a6ca-d283-4b4f-8f56-a87e9472ecfe'
    AND question_number BETWEEN 26 AND 50
    AND (section_id IS NULL OR section_id <> 'b43611ad-7079-4422-bb30-4f377ab7ddab');

  GET DIAGNOSTICS v_rec_count = ROW_COUNT;
  v_updated := v_updated + v_rec_count;

  UPDATE public.questions
  SET section_id = 'a3469879-1fa7-4289-8572-2a4343b078e2',
      updated_at = NOW()
  WHERE pyq_paper_id = '7b23a6ca-d283-4b4f-8f56-a87e9472ecfe'
    AND question_number BETWEEN 51 AND 75
    AND (section_id IS NULL OR section_id <> 'a3469879-1fa7-4289-8572-2a4343b078e2');

  GET DIAGNOSTICS v_rec_count = ROW_COUNT;
  v_updated := v_updated + v_rec_count;

  UPDATE public.questions
  SET section_id = 'adccb64d-fb1e-4ac7-b4b1-8c1578311f91',
      updated_at = NOW()
  WHERE pyq_paper_id = '7b23a6ca-d283-4b4f-8f56-a87e9472ecfe'
    AND question_number BETWEEN 76 AND 100
    AND (section_id IS NULL OR section_id <> 'adccb64d-fb1e-4ac7-b4b1-8c1578311f91');

  GET DIAGNOSTICS v_rec_count = ROW_COUNT;
  v_updated := v_updated + v_rec_count;

  -- Generic fallback for any other question where section_id is NULL:
  -- Attempt to match by question source or text against exam_sections.name or slug
  UPDATE public.questions q
  SET section_id = es.id,
      updated_at = NOW()
  FROM public.exam_sections es
  WHERE q.section_id IS NULL
    AND q.exam_id = es.exam_id
    AND (
      LOWER(q.source) LIKE '%' || LOWER(es.slug) || '%' OR
      LOWER(q.source) LIKE '%' || LOWER(es.name) || '%'
    );

  reconciled_count := v_updated;
  details := format('Reconciled %s questions to their canonical exam sections.', v_updated);
  RETURN NEXT;
END;
$$;

-- Execute the reconciliation immediately
SELECT * FROM public.reconcile_question_taxonomy();
