-- ==============================================================================
-- 20260831_fix_questions_rls_grant.sql
-- Fix P0 Dashboard Load Error: "permission denied for table questions"
-- 1. Grant SELECT table privileges on public.questions & public.question_options
--    to authenticated and anon roles.
-- 2. Maintain strict Row Level Security (RLS) on public.questions.
-- 3. Ensure write operations (INSERT/UPDATE/DELETE) remain admin-only.
-- ==============================================================================

-- 1. Table-level SELECT grants required by Postgres before evaluating RLS
GRANT SELECT ON public.questions TO authenticated, anon;
GRANT SELECT ON public.question_options TO authenticated, anon;

-- 2. Ensure RLS is active
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_options ENABLE ROW LEVEL SECURITY;

-- 3. Re-apply / Ensure clean SELECT policy for public/authenticated read
DROP POLICY IF EXISTS "Allow public read questions" ON public.questions;
DROP POLICY IF EXISTS "Public read questions" ON public.questions;
DROP POLICY IF EXISTS "questions_select_policy" ON public.questions;

CREATE POLICY "Allow public read questions" ON public.questions
  FOR SELECT TO public
  USING (true);

-- 4. Re-apply / Ensure clean SELECT policy for question_options
DROP POLICY IF EXISTS "Allow public read question_options" ON public.question_options;
DROP POLICY IF EXISTS "Public read question_options" ON public.question_options;

CREATE POLICY "Allow public read question_options" ON public.question_options
  FOR SELECT TO public
  USING (true);

-- 5. Preserve strict admin write restrictions (INSERT, UPDATE, DELETE)
DROP POLICY IF EXISTS "Admin manage questions" ON public.questions;

CREATE POLICY "Admin manage questions" ON public.questions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin manage question_options" ON public.question_options;

CREATE POLICY "Admin manage question_options" ON public.question_options
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));
