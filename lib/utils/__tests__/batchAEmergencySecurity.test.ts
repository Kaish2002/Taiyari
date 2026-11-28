// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();

test('BATCH-A-1: 2026112901 drops all 5 *_for_test RPCs and revokes anon/public EXECUTE', async () => {
  const sql = await fs.readFile(
    path.join(ROOT, 'supabase/migrations/2026112901_drop_test_rpcs_and_revoke_anon_definer.sql'),
    'utf8'
  );
  for (const fn of [
    'get_profile_for_test',
    'reset_profile_for_test',
    'save_user_onboarding_profile_for_test',
    'set_profile_target_exams_for_test',
    'start_test_attempt_for_test',
  ]) {
    assert.ok(sql.includes(`DROP FUNCTION IF EXISTS public.${fn}`), `Missing DROP for ${fn}`);
  }
  assert.ok(sql.includes('REVOKE ALL ON FUNCTION public.internal_refresh_user_summary(uuid) FROM PUBLIC, anon, authenticated'));
  assert.ok(sql.includes('REVOKE EXECUTE ON FUNCTION public.start_test_attempt(uuid) FROM PUBLIC, anon'));
});

test('BATCH-A-2: 2026112902 hardens pyq_processing_jobs and question_attempts RLS', async () => {
  const sql = await fs.readFile(
    path.join(ROOT, 'supabase/migrations/2026112902_harden_pyq_jobs_and_question_attempts_rls.sql'),
    'utf8'
  );
  assert.ok(sql.includes('DROP POLICY IF EXISTS "Allow service and admin manage PYQ processing jobs" ON public.pyq_processing_jobs'));
  assert.ok(sql.includes('public.is_admin(public.current_user_profile_id())'));
  assert.ok(sql.includes('user_id = public.current_user_profile_id()'));
  assert.ok(sql.includes("q.status = 'published'"));
});

test('BATCH-A-3: 2026112903 drops blanket documents/CA reads and migrates storage admin policies', async () => {
  const sql = await fs.readFile(
    path.join(ROOT, 'supabase/migrations/2026112903_harden_storage_buckets_rls.sql'),
    'utf8'
  );
  assert.ok(sql.includes('DROP POLICY IF EXISTS "documents_read_authenticated" ON storage.objects'));
  assert.ok(sql.includes('DROP POLICY IF EXISTS "CA bucket read authenticated" ON storage.objects'));
  const sqlNoComments = sql.replace(/--.*$/gm, '');
  assert.ok(!sqlNoComments.includes('is_admin(auth.uid())'), 'Forward storage migration must not use auth.uid()');
  assert.ok(sql.includes('public.is_admin(public.current_user_profile_id())'));
});

test('BATCH-A-4: 2026112904 revokes correct_option and explanation SELECT from anon & authenticated', async () => {
  const sql = await fs.readFile(
    path.join(ROOT, 'supabase/migrations/2026112904_restrict_question_answer_confidentiality.sql'),
    'utf8'
  );
  assert.ok(sql.includes('REVOKE SELECT'));
  assert.ok(sql.includes('correct_option'));
  assert.ok(sql.includes('explanation'));
  assert.ok(sql.includes('FROM anon, authenticated'));
});

test('BATCH-A-5: 2026112905 sets security_invoker on v_admin_questions_status and pins search_path', async () => {
  const sql = await fs.readFile(
    path.join(ROOT, 'supabase/migrations/2026112905_harden_views_and_function_search_paths.sql'),
    'utf8'
  );
  assert.ok(sql.includes('ALTER VIEW public.v_admin_questions_status SET (security_invoker = true)'));
  assert.ok(sql.includes('REVOKE ALL ON public.v_admin_questions_status FROM anon, authenticated'));
  assert.ok(sql.includes('ALTER FUNCTION public.protect_root_super_admin() SET search_path = public, pg_temp'));
});

test('BATCH-A-6: Clerk Admin MFA fails closed in authGuard, middleware, admin layout, and mfa-setup', async () => {
  const [authGuard, middleware, layout, mfaSetup] = await Promise.all([
    fs.readFile(path.join(ROOT, 'lib/pyq/authGuard.ts'), 'utf8'),
    fs.readFile(path.join(ROOT, 'middleware.ts'), 'utf8'),
    fs.readFile(path.join(ROOT, 'app/admin/layout.tsx'), 'utf8'),
    fs.readFile(path.join(ROOT, 'app/admin/mfa-setup/page.tsx'), 'utf8'),
  ]);

  assert.ok(!authGuard.includes("authResult.authSource === 'supabase' && requireAal2"), 'authGuard must enforce requireAal2 for Clerk too');
  assert.ok(middleware.includes('hasVerifiedClerkSecondFactor(clerkFactorVerificationAge)'), 'middleware must check Clerk 2FA');
  assert.ok(!layout.includes("if (authResult.authSource === 'supabase')"), 'admin layout must enforce aal2 for Clerk too');
  assert.ok(mfaSetup.includes('<AdminClerkMfaSetupClient />'), 'mfa-setup must render Clerk MFA setup when unverified');
});

test('BATCH-A-7: /api/feed does not expose correct_option or explanation in anon/public query', async () => {
  const feedRoute = await fs.readFile(path.join(ROOT, 'app/api/feed/route.ts'), 'utf8');
  assert.ok(!feedRoute.includes('correct_option'), '/api/feed must not select correct_option directly');
});

test('BATCH-A-8: No rollback scripts exist in supabase/migrations/ and recovery scripts are isolated', async () => {
  const migFiles = await fs.readdir(path.join(ROOT, 'supabase/migrations'));
  const rollbacksInMigrations = migFiles.filter((f) => f.toLowerCase().includes('rollback'));
  assert.equal(rollbacksInMigrations.length, 0, `Rollback scripts must NOT reside in supabase/migrations/: ${rollbacksInMigrations.join(', ')}`);

  const recFiles = await fs.readdir(path.join(ROOT, 'supabase/recovery/batch-a'));
  assert.equal(recFiles.filter((f) => f.endsWith('_rollback.sql')).length, 5, 'All 5 Batch A rollback scripts must exist in supabase/recovery/batch-a/');

  const legacyRecFiles = await fs.readdir(path.join(ROOT, 'supabase/recovery/legacy'));
  assert.ok(legacyRecFiles.includes('20261002_admin_identity_bridge_rollback.sql'), 'Legacy rollback must reside in supabase/recovery/legacy/');
});
