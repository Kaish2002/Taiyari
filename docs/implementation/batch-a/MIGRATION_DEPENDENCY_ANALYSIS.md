# Batch A — Migration Dependency Analysis

1. **Application Dependencies on `2026112901` (`*_for_test`):**
   - `grep` across `app/`, `lib/`, `scripts/` confirmed **zero** production app or API dependencies on `*_for_test` RPCs.
   - `start_test_attempt`..`submit_test_attempt` retain `authenticated` `EXECUTE` (broken for browser Clerk users until Batch B `TB-P0-001`, unaffected by revoking `anon`).
2. **Application Dependencies on `2026112902` (`pyq_processing_jobs` & `question_attempts`):**
   - All `/api/admin/pyq/*` routes use `getPyqServerSupabase()` (`service_role`), which bypasses RLS.
   - `app/admin/pyqs/**` client pages require Clerk JWT (Batch B) or server APIs; currently protected by `TB-P0-002` fail-closed admin gate.
3. **Application Dependencies on `2026112903` (`storage.objects`):**
   - `/api/pyq/download/[paperId]`, `/api/exam-guides/[slug]/download`, and `/api/live-forms/documents/resolve` generate signed URLs via `service_role` (`getAdminStorageClient()`), so published document downloads remain functional.
4. **Application Dependencies on `2026112904` (`questions` column revoke):**
   - `app/api/feed/route.ts` updated in Batch A to omit `correct_option`/`explanation`.
   - `/pyqs` & `/mock-tests` are currently gated (`<SectionComingSoon />`). Any direct anon client queries on `/exams/[slug]/pyq/**` or `/exams/[slug]/[subject]/[topic]` selecting `correct_option` will fail until Batch F server-mediated practice APIs are implemented.
5. **Application Dependencies on `2026112905` (`v_admin_questions_status` & `search_path`):**
   - Zero `app/` or `lib/` references to `v_admin_questions_status`. All 9 functions qualify `public.*` or use `public, pg_temp`.
