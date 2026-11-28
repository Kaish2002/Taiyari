# Batch A — Emergency Security Remediation: Implementation Summary

**Branch:** `fix/batch-a-emergency-security` (from `main` @ `4c764c44c7ce0ef1302cf36937cf7d6d1f54cb14`)  
**Status:** Implemented locally and verified via unit/contract tests. **NOT** yet applied to production (`fgeynvegdligvuqwprks`) or deployed to Vercel (awaiting separate production approval).

## Issues Implemented Locally
- **`TB-SEC-P0-001`:** `2026112901_drop_test_rpcs_and_revoke_anon_definer.sql` drops all 5 `*_for_test` `SECURITY DEFINER` RPCs and revokes `PUBLIC`/`anon` `EXECUTE` on internal/trigger/authenticated RPCs.
- **`TB-SEC-P0-002` & `TB-SEC-P0-003`:** `2026112902_harden_pyq_jobs_and_question_attempts_rls.sql` locks `pyq_processing_jobs` to `is_admin(current_user_profile_id())` and restricts `question_attempts` `INSERT` to authenticated owner + published questions.
- **`TB-SEC-P0-004`:** `2026112903_harden_storage_buckets_rls.sql` removes blanket `documents_read_authenticated` & `CA bucket read authenticated` policies and updates storage admin policies to `current_user_profile_id()`.
- **`TB-SEC-P0-005`:** `2026112904_restrict_question_answer_confidentiality.sql` revokes `SELECT` on `correct_option`, `explanation`, `explanation_hi`, `explanation_image_path`, `ai_confidence` from `anon`/`authenticated`; `app/api/feed/route.ts` updated to omit those columns.
- **`TB-SEC-P1-001` & Mutable `search_path`:** `2026112905_harden_views_and_function_search_paths.sql` sets `security_invoker = true` on `v_admin_questions_status`, revokes `anon`/`authenticated` access, and pins `search_path = public, pg_temp` on all 9 remaining functions.
- **`TB-P0-002` (Immediate Containment):** `lib/pyq/authGuard.ts`, `middleware.ts`, `app/admin/layout.tsx`, and `app/admin/mfa-setup/page.tsx` updated to fail closed on unverified Clerk admin 2FA.
