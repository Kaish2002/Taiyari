-- ==============================================================================
-- 20260829_030_harden_attempt_and_user_rls.sql
-- Fix P0: attempts, answers, bookmarks and performance summary RLS
-- Eliminates anonymous full-table access (OR auth.uid() IS NULL) and post-submission tampering.
-- ==============================================================================

-- 1. TEST_ATTEMPTS
DROP POLICY IF EXISTS "Allow all"                      ON public.test_attempts;
DROP POLICY IF EXISTS "Allow public read test_attempts" ON public.test_attempts;
DROP POLICY IF EXISTS "Allow write for all on test_attempts" ON public.test_attempts;
DROP POLICY IF EXISTS "Users read own test_attempts"   ON public.test_attempts;
DROP POLICY IF EXISTS "Users insert own test_attempts" ON public.test_attempts;
DROP POLICY IF EXISTS "Users update own test_attempts" ON public.test_attempts;
DROP POLICY IF EXISTS "attempts_select_own"            ON public.test_attempts;
DROP POLICY IF EXISTS "attempts_insert_own"            ON public.test_attempts;
DROP POLICY IF EXISTS "attempts_update_own_in_progress" ON public.test_attempts;
DROP POLICY IF EXISTS "Admin manage test_attempts"     ON public.test_attempts;

CREATE POLICY "attempts_select_own" ON public.test_attempts
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "attempts_insert_own" ON public.test_attempts
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "attempts_update_own_in_progress" ON public.test_attempts
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND status = 'in_progress')
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin manage test_attempts" ON public.test_attempts
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));


-- 2. TEST_ANSWERS (Scoped through parent attempt)
DROP POLICY IF EXISTS "Allow all"                        ON public.test_answers;
DROP POLICY IF EXISTS "Allow public read test_answers"   ON public.test_answers;
DROP POLICY IF EXISTS "Allow write for all on test_answers" ON public.test_answers;
DROP POLICY IF EXISTS "Users manage test_answers"        ON public.test_answers;
DROP POLICY IF EXISTS "answers_select_own"               ON public.test_answers;
DROP POLICY IF EXISTS "answers_write_own_in_progress"    ON public.test_answers;
DROP POLICY IF EXISTS "answers_update_own_in_progress"   ON public.test_answers;
DROP POLICY IF EXISTS "Admin manage test_answers"        ON public.test_answers;

CREATE POLICY "answers_select_own" ON public.test_answers
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.test_attempts a
      WHERE a.id = test_answers.attempt_id AND a.user_id = auth.uid()
    ) OR public.is_admin(auth.uid())
  );

CREATE POLICY "answers_write_own_in_progress" ON public.test_answers
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.test_attempts a
      WHERE a.id = test_answers.attempt_id
        AND a.user_id = auth.uid()
        AND a.status = 'in_progress'
    )
  );

CREATE POLICY "answers_update_own_in_progress" ON public.test_answers
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.test_attempts a
      WHERE a.id = test_answers.attempt_id
        AND a.user_id = auth.uid()
        AND a.status = 'in_progress'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.test_attempts a
      WHERE a.id = test_answers.attempt_id AND a.user_id = auth.uid()
    )
  );

CREATE POLICY "Admin manage test_answers" ON public.test_answers
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));


-- 3. BOOKMARKS
DROP POLICY IF EXISTS "Allow all"                      ON public.bookmarks;
DROP POLICY IF EXISTS "Allow public read bookmarks"    ON public.bookmarks;
DROP POLICY IF EXISTS "Allow write for all on bookmarks" ON public.bookmarks;
DROP POLICY IF EXISTS "Users manage bookmarks"         ON public.bookmarks;
DROP POLICY IF EXISTS "bookmarks_own"                  ON public.bookmarks;
DROP POLICY IF EXISTS "Admin manage bookmarks"         ON public.bookmarks;

CREATE POLICY "bookmarks_own" ON public.bookmarks
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin manage bookmarks" ON public.bookmarks
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));


-- 4. USER_PERFORMANCE_SUMMARY (Read-only to owner; written by server functions)
DROP POLICY IF EXISTS "Allow all"                                 ON public.user_performance_summary;
DROP POLICY IF EXISTS "Allow public read user_performance_summary" ON public.user_performance_summary;
DROP POLICY IF EXISTS "Allow write for all on user_performance_summary" ON public.user_performance_summary;
DROP POLICY IF EXISTS "Users read own performance_summary"        ON public.user_performance_summary;
DROP POLICY IF EXISTS "summary_select_own"                        ON public.user_performance_summary;
DROP POLICY IF EXISTS "Admin manage performance_summary"          ON public.user_performance_summary;

CREATE POLICY "summary_select_own" ON public.user_performance_summary
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Admin manage performance_summary" ON public.user_performance_summary
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));
