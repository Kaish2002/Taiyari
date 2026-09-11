-- ==============================================================================
-- 20260829_040_harden_support_rls.sql
-- Fix P0: support requests & question reports leak personal data (PII)
-- Preserves anonymous ticket creation while forbidding reading other users' tickets.
-- ==============================================================================

-- 1. SUPPORT_REQUESTS
DROP POLICY IF EXISTS "Allow all"                          ON public.support_requests;
DROP POLICY IF EXISTS "Allow public read support_requests" ON public.support_requests;
DROP POLICY IF EXISTS "Allow write for all on support_requests" ON public.support_requests;
DROP POLICY IF EXISTS "Users read own support_requests"   ON public.support_requests;
DROP POLICY IF EXISTS "Users insert support_requests"     ON public.support_requests;
DROP POLICY IF EXISTS "support_select_own"                ON public.support_requests;
DROP POLICY IF EXISTS "support_insert"                    ON public.support_requests;
DROP POLICY IF EXISTS "Admin manage support_requests"     ON public.support_requests;

CREATE POLICY "support_select_own" ON public.support_requests
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "support_insert" ON public.support_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (user_id IS NULL OR auth.uid() = user_id);

CREATE POLICY "Admin manage support_requests" ON public.support_requests
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));


-- 2. QUESTION_REPORTS
DROP POLICY IF EXISTS "Allow all"                          ON public.question_reports;
DROP POLICY IF EXISTS "Allow public read question_reports" ON public.question_reports;
DROP POLICY IF EXISTS "Allow write for all on question_reports" ON public.question_reports;
DROP POLICY IF EXISTS "Users manage own question_reports" ON public.question_reports;
DROP POLICY IF EXISTS "reports_select_own"                ON public.question_reports;
DROP POLICY IF EXISTS "reports_insert_own"                ON public.question_reports;
DROP POLICY IF EXISTS "Admin manage question_reports"     ON public.question_reports;

CREATE POLICY "reports_select_own" ON public.question_reports
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "reports_insert_own" ON public.question_reports
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin manage question_reports" ON public.question_reports
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));
