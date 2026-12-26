-- =============================================================================
-- PYQ papers: a separate Hindi question paper
-- =============================================================================
-- RUN THIS BEFORE the matching app version is deployed. It only adds a column, and the
-- site before it keeps working.
--
--   * question_pdf_path_hi: the question paper in Hindi, for exams such as SSC that give
--     one PDF per language. question_pdf_path stays the English (or bilingual) paper.
-- The file stays in the private 'documents' bucket; the site signs a link for each view.
-- Safe to re-run.
-- =============================================================================
ALTER TABLE public.pyq_papers
  ADD COLUMN IF NOT EXISTS question_pdf_path_hi TEXT;

GRANT SELECT (question_pdf_path_hi) ON public.pyq_papers TO anon, authenticated;
