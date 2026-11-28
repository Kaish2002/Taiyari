# Batch A — Database Authorization Test Results

**Date:** 2026-11-29  
**Target Database:** None executed yet (`rauydmmkezymesblrojo` is `INACTIVE`; local Docker/Postgres absent; Production `fgeynvegdligvuqwprks` untouched; CI workflow `.github/workflows/db-security-tests.yml` + `scripts/ci/batch-a-db-security-tests.sql` prepared and awaiting user `git push`).

## 1. Live PostgreSQL Authorization Test Matrix (14 Tests)

| # | Issue ID | Verification Scenario | Status |
| --- | --- | --- | --- |
| 1 | `TB-SEC-P0-001` | `*_for_test` RPCs (5 functions) no longer exist in `pg_proc` | **UNVERIFIED (BLOCKED)** |
| 2 | `TB-SEC-P0-001` | `anon` cannot `EXECUTE` student lifecycle RPCs (`start_test_attempt`, `get_attempt_questions`, `save_test_answer`, `submit_test_attempt`, `get_attempt_percentile`, `record_question_revision_attempt`, `save_user_onboarding_profile`, `touch_streak`) | **UNVERIFIED (BLOCKED)** |
| 3 | `TB-SEC-P0-001` | `authenticated` student CAN `EXECUTE` student lifecycle RPCs for own attempts | **UNVERIFIED (BLOCKED)** |
| 4 | `TB-SEC-P0-001` | `anon` / `authenticated` cannot `EXECUTE` internal trigger/helper functions | **UNVERIFIED (BLOCKED)** |
| 5 | `TB-SEC-P0-002` | `anon` & non-admin `authenticated` cannot `SELECT`/`INSERT`/`UPDATE`/`DELETE` `public.pyq_processing_jobs` | **UNVERIFIED (BLOCKED)** |
| 6 | `TB-SEC-P0-002` | Active Clerk/legacy admin (`is_admin(current_user_profile_id())`) can manage `public.pyq_processing_jobs` | **UNVERIFIED (BLOCKED)** |
| 7 | `TB-SEC-P0-003` | `anon` cannot `INSERT` into `public.question_attempts` | **UNVERIFIED (BLOCKED)** |
| 8 | `TB-SEC-P0-003` | `authenticated` student can `INSERT` own `question_attempts` for published questions, cannot forge `user_id` or target unpublished questions | **UNVERIFIED (BLOCKED)** |
| 9 | `TB-SEC-P0-004` | `authenticated` student cannot read unpublished/raw objects in `documents` or `CA` storage buckets | **UNVERIFIED (BLOCKED)** |
| 10 | `TB-SEC-P0-004` | Admin (`is_admin(current_user_profile_id())`) can manage `documents` and `exam-guides` storage objects | **UNVERIFIED (BLOCKED)** |
| 11 | `TB-SEC-P0-005` | `anon` & `authenticated` `SELECT` on `correct_option`, `explanation`, `explanation_hi`, `explanation_image_path`, `ai_confidence` from `public.questions` is denied by PostgreSQL | **UNVERIFIED (BLOCKED)** |
| 12 | `TB-SEC-P0-005` | `anon` & `authenticated` `SELECT` of non-confidential question columns (`id`, `question_text`, `options`, etc.) succeeds for published questions | **UNVERIFIED (BLOCKED)** |
| 13 | `TB-SEC-P1-001` | `public.v_admin_questions_status` has `security_invoker = true` and denies `anon`/`authenticated` | **UNVERIFIED (BLOCKED)** |
| 14 | Search Path | All 9 functions in `2026112905` have `proconfig` pinning `search_path=public, pg_temp` | **UNVERIFIED (BLOCKED)** |

## 2. Static & Mocked Security Verification (Executed Locally)

While live PostgreSQL execution is blocked, all **46/46** targeted Batch A and P0/P1 security regression tests passed locally:
- `lib/utils/__tests__/batchAEmergencySecurity.test.ts` (8/8)
- `lib/utils/__tests__/adminClerkMfa.test.ts` (17/17, including `CLERK-MFA-HELPER` and Scenarios `A`–`P`)
- `lib/utils/__tests__/securityRegressionP0.test.ts` (14/14)
- `lib/utils/__tests__/securityRegressionP1.test.ts` (7/7)
