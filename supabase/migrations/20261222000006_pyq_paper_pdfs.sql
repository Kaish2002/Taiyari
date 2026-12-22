-- =============================================================================
-- PYQ papers: one PDF without and one PDF with solutions
-- =============================================================================
-- RUN THIS BEFORE the matching app version is deployed. It only adds columns, and the
-- site before it keeps working.
--
--   * question_pdf_path: the question paper alone. pdf_storage_path stays the PDF with
--     solutions, so papers that already have one keep it.
--   * allow_download: false means students read the PDFs on the page and get no download
--     button or download link.
-- Both files stay in the private 'documents' bucket; the site signs a link for each view.
-- Safe to re-run.
-- =============================================================================
ALTER TABLE public.pyq_papers
  ADD COLUMN IF NOT EXISTS question_pdf_path TEXT,
  ADD COLUMN IF NOT EXISTS allow_download BOOLEAN NOT NULL DEFAULT true;

GRANT SELECT (question_pdf_path, allow_download) ON public.pyq_papers TO anon, authenticated;
