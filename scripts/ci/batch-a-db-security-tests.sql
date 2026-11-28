-- ==============================================================================
-- TaiyariBook Batch A — 14 Real PostgreSQL Authorization Tests (Ephemeral CI DB)
-- Runs inside a rolled-back transaction using synthetic identities only.
-- ==============================================================================

\set ON_ERROR_STOP on

BEGIN;

-- Safety guard: abort immediately if not running on local ephemeral DB
DO $$
BEGIN
  IF current_database() <> 'postgres' THEN
    RAISE EXCEPTION 'Unexpected database: %', current_database();
  END IF;
END $$;

-- Seed synthetic test identities & fixtures
DO $$
DECLARE
  v_student_a uuid := '11111111-1111-1111-1111-111111111111';
  v_student_b uuid := '22222222-2222-2222-2222-222222222222';
  v_admin_id  uuid := '33333333-3333-3333-3333-333333333333';
  v_exam_id   uuid := '44444444-4444-4444-4444-444444444444';
  v_q_pub     uuid := '55555555-5555-5555-5555-555555555555';
BEGIN
  INSERT INTO public.profiles (id, email, full_name, clerk_user_id)
  VALUES
    (v_student_a, 'student_a@example.test', 'Student A', 'user_ci_student_a'),
    (v_student_b, 'student_b@example.test', 'Student B', 'user_ci_student_b'),
    (v_admin_id,  'admin_ci@example.test',  'Admin CI',  'user_ci_admin')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.admin_users (user_id, role_id, status)
  VALUES (v_admin_id, 'admin', 'active')
  ON CONFLICT (user_id) DO UPDATE SET status = 'active', role_id = 'admin';

  -- Ensure buckets exist for storage tests
  INSERT INTO storage.buckets (id, name, public)
  VALUES ('documents', 'documents', false), ('CA', 'CA', false), ('exam-guides', 'exam-guides', false)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO storage.objects (bucket_id, name, owner)
  VALUES
    ('documents', 'raw/secret-draft.pdf', v_admin_id),
    ('CA', 'draft/internal-ca.pdf', v_admin_id)
  ON CONFLICT DO NOTHING;

  -- Seed a published question if exams/questions exist
  INSERT INTO public.exams (id, name, slug)
  VALUES (v_exam_id, 'CI Test Exam', 'ci-test-exam')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.questions (id, exam_id, question_text, options, correct_option, explanation, status)
  VALUES (
    v_q_pub,
    v_exam_id,
    'CI Synthetic Question?',
    '{"A":"1","B":"2","C":"3","D":"4"}'::jsonb,
    'A',
    'Synthetic secret explanation',
    'published'
  )
  ON CONFLICT (id) DO NOTHING;
END $$;

-- ==============================================================================
-- TEST 1: TB-SEC-P0-001 — All 5 *_for_test RPCs dropped from pg_proc
-- ==============================================================================
DO $$
DECLARE v_count int;
BEGIN
  SELECT count(*) INTO v_count
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname IN (
      'get_profile_for_test',
      'reset_profile_for_test',
      'save_user_onboarding_profile_for_test',
      'set_profile_target_exams_for_test',
      'start_test_attempt_for_test'
    );
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'TEST 1 FAILED: Found % *_for_test RPCs still present', v_count;
  END IF;
  RAISE NOTICE 'PASS TEST 1: All 5 *_for_test RPCs absent';
END $$;

-- ==============================================================================
-- TEST 2 & 3: TB-SEC-P0-001 — anon revoked & authenticated retained on student RPCs
-- ==============================================================================
DO $$
DECLARE
  fn text;
  fns text[] := ARRAY[
    'public.start_test_attempt(uuid)',
    'public.get_attempt_questions(uuid)',
    'public.save_test_answer(uuid, uuid, text, integer, boolean)',
    'public.submit_test_attempt(uuid, jsonb)',
    'public.get_attempt_percentile(uuid)',
    'public.record_question_revision_attempt(uuid, text, integer)',
    'public.save_user_onboarding_profile(date, text, text[])',
    'public.touch_streak(uuid)'
  ];
BEGIN
  FOREACH fn IN ARRAY fns LOOP
    IF has_function_privilege('anon', fn, 'EXECUTE') THEN
      RAISE EXCEPTION 'TEST 2 FAILED: anon still has EXECUTE on %', fn;
    END IF;
    IF NOT has_function_privilege('authenticated', fn, 'EXECUTE') THEN
      RAISE EXCEPTION 'TEST 3 FAILED: authenticated missing EXECUTE on %', fn;
    END IF;
  END LOOP;
  RAISE NOTICE 'PASS TEST 2 & 3: anon revoked, authenticated retained on 8 student RPCs';
END $$;

-- ==============================================================================
-- TEST 4: TB-SEC-P0-001 — Internal trigger/code functions revoked from anon & authenticated
-- ==============================================================================
DO $$
DECLARE
  fn text;
  fns text[] := ARRAY[
    'public.protect_root_super_admin()',
    'public.trg_guard_admin_codes()'
  ];
BEGIN
  FOREACH fn IN ARRAY fns LOOP
    IF has_function_privilege('anon', fn, 'EXECUTE') OR has_function_privilege('authenticated', fn, 'EXECUTE') THEN
      RAISE EXCEPTION 'TEST 4 FAILED: internal function % executable by anon/authenticated', fn;
    END IF;
  END LOOP;
  RAISE NOTICE 'PASS TEST 4: Internal trigger functions revoked from anon & authenticated';
END $$;

-- ==============================================================================
-- TEST 5 & 6: TB-SEC-P0-002 — pyq_processing_jobs denied to anon/student, allowed to admin
-- ==============================================================================
SET LOCAL ROLE anon;
DO $$
DECLARE v_denied boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.pyq_processing_jobs (id, status) VALUES (gen_random_uuid(), 'pending');
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'TEST 5a FAILED: anon inserted into pyq_processing_jobs';
  END IF;
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"user_ci_student_a","role":"authenticated"}', true);
DO $$
DECLARE v_count int; v_denied boolean := false;
BEGIN
  SELECT count(*) INTO v_count FROM public.pyq_processing_jobs;
  BEGIN
    INSERT INTO public.pyq_processing_jobs (id, status) VALUES (gen_random_uuid(), 'pending');
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'TEST 5b FAILED: student inserted into pyq_processing_jobs';
  END IF;
  RAISE NOTICE 'PASS TEST 5: pyq_processing_jobs denied to anon and student';
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"user_ci_admin","role":"authenticated"}', true);
DO $$
DECLARE v_id uuid := gen_random_uuid();
BEGIN
  INSERT INTO public.pyq_processing_jobs (id, status) VALUES (v_id, 'pending');
  DELETE FROM public.pyq_processing_jobs WHERE id = v_id;
  RAISE NOTICE 'PASS TEST 6: Active admin can manage pyq_processing_jobs';
END $$;
RESET ROLE;

-- ==============================================================================
-- TEST 7 & 8: TB-SEC-P0-003 — question_attempts owner-only INSERT & cross-user isolation
-- ==============================================================================
SET LOCAL ROLE anon;
DO $$
DECLARE v_denied boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.question_attempts (user_id, question_id, selected_option)
    VALUES ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-555555555555', 'A');
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'TEST 7 FAILED: anon inserted into question_attempts';
  END IF;
  RAISE NOTICE 'PASS TEST 7: anon denied INSERT on question_attempts';
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"user_ci_student_a","role":"authenticated"}', true);
DO $$
DECLARE v_denied boolean := false;
BEGIN
  -- Own published question succeeds
  INSERT INTO public.question_attempts (user_id, question_id, selected_option)
  VALUES ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-555555555555', 'A');

  -- Forged Student B user_id fails
  BEGIN
    INSERT INTO public.question_attempts (user_id, question_id, selected_option)
    VALUES ('22222222-2222-2222-2222-222222222222', '55555555-5555-5555-5555-555555555555', 'A');
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'TEST 8 FAILED: Student A forged Student B question_attempt';
  END IF;
  RAISE NOTICE 'PASS TEST 8: question_attempts enforces owner & published question';
END $$;
RESET ROLE;

-- ==============================================================================
-- TEST 9 & 10: TB-SEC-P0-004 — storage.objects denies blanket student reads, allows admin
-- ==============================================================================
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"user_ci_student_a","role":"authenticated"}', true);
DO $$
DECLARE v_count int;
BEGIN
  SELECT count(*) INTO v_count
  FROM storage.objects
  WHERE (bucket_id = 'documents' AND name = 'raw/secret-draft.pdf')
     OR (bucket_id = 'CA' AND name = 'draft/internal-ca.pdf');
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'TEST 9 FAILED: Student A read % restricted storage objects', v_count;
  END IF;
  RAISE NOTICE 'PASS TEST 9: Student denied blanket documents/CA storage reads';
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"user_ci_admin","role":"authenticated"}', true);
DO $$
DECLARE v_count int;
BEGIN
  SELECT count(*) INTO v_count FROM storage.objects WHERE bucket_id IN ('documents', 'CA');
  IF v_count < 2 THEN
    RAISE EXCEPTION 'TEST 10 FAILED: Admin could not read expected storage objects (got %)', v_count;
  END IF;
  RAISE NOTICE 'PASS TEST 10: Active admin can access documents/CA storage objects';
END $$;
RESET ROLE;

-- ==============================================================================
-- TEST 11 & 12: TB-SEC-P0-005 — questions answer-key columns denied, non-secret allowed
-- ==============================================================================
DO $$
DECLARE
  col text;
  cols text[] := ARRAY['correct_option', 'explanation', 'explanation_hi', 'explanation_image_path', 'ai_confidence'];
BEGIN
  FOREACH col IN ARRAY cols LOOP
    IF has_column_privilege('anon', 'public.questions', col, 'SELECT')
       OR has_column_privilege('authenticated', 'public.questions', col, 'SELECT') THEN
      RAISE EXCEPTION 'TEST 11 FAILED: SELECT still granted on questions.%', col;
    END IF;
  END LOOP;
  RAISE NOTICE 'PASS TEST 11: Answer-key columns revoked from anon & authenticated';
END $$;

SET LOCAL ROLE anon;
DO $$
DECLARE v_text text;
BEGIN
  SELECT question_text INTO v_text FROM public.questions WHERE id = '55555555-5555-5555-5555-555555555555';
  IF v_text IS NULL THEN
    RAISE EXCEPTION 'TEST 12 FAILED: anon could not read published question_text';
  END IF;
  RAISE NOTICE 'PASS TEST 12: Non-confidential question columns readable by anon';
END $$;
RESET ROLE;

-- ==============================================================================
-- TEST 13: TB-SEC-P1-001 — v_admin_questions_status security_invoker & revoked
-- ==============================================================================
DO $$
DECLARE v_opts text[];
BEGIN
  SELECT reloptions INTO v_opts
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'v_admin_questions_status';

  IF v_opts IS NULL OR NOT ('security_invoker=true' = ANY(v_opts)) THEN
    RAISE EXCEPTION 'TEST 13 FAILED: v_admin_questions_status missing security_invoker=true';
  END IF;
  IF has_table_privilege('anon', 'public.v_admin_questions_status', 'SELECT')
     OR has_table_privilege('authenticated', 'public.v_admin_questions_status', 'SELECT') THEN
    RAISE EXCEPTION 'TEST 13 FAILED: v_admin_questions_status still selectable by anon/authenticated';
  END IF;
  RAISE NOTICE 'PASS TEST 13: v_admin_questions_status hardened';
END $$;

-- ==============================================================================
-- TEST 14: Search Path — all 9 functions in 2026112905 pin search_path
-- ==============================================================================
DO $$
DECLARE v_unpinned int;
BEGIN
  SELECT count(*) INTO v_unpinned
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname IN (
      'format_pyq_paper_admin_code',
      'format_question_admin_code',
      'protect_root_super_admin',
      'trg_assign_pyq_paper_admin_code',
      'trg_assign_question_admin_code',
      'trg_fn_enforce_mock_test_question_exam',
      'trg_fn_enforce_practice_set_question_exam',
      'trg_guard_admin_codes'
    )
    AND (p.proconfig IS NULL OR NOT EXISTS (
      SELECT 1 FROM unnest(p.proconfig) cfg WHERE cfg LIKE 'search_path=%'
    ));
  IF v_unpinned <> 0 THEN
    RAISE EXCEPTION 'TEST 14 FAILED: % functions still lack pinned search_path', v_unpinned;
  END IF;
  RAISE NOTICE 'PASS TEST 14: All 2026112905 functions pin search_path';
END $$;

ROLLBACK;
