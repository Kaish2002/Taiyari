# Batch A — Final Security Review

**Branch:** `fix/batch-a-emergency-security`  
**Base Commit (`main`):** `4c764c44c7ce0ef1302cf36937cf7d6d1f54cb14`  
**Previous Batch A Commit:** `23c45ca688783f82997950438e9d88484f766e98`

---

## 1. Per-Issue Verification Classification

| Issue ID | Classification | Supporting Evidence |
| :--- | :---: | :--- |
| `TB-SEC-P0-001` | **PASS (Local) / UNVERIFIED (Live DB Exec)** | `2026112901` drops all 5 `*_for_test` RPCs & revokes `PUBLIC`/`anon` `EXECUTE` on internal/trigger/student RPCs; verified in `BATCH-A-1`. Isolated Postgres execution blocked by missing Docker (`DOCKER_RUNNING=false`). |
| `TB-SEC-P0-002` | **PASS (Local) / UNVERIFIED (Live DB Exec)** | `2026112902` drops `{public}` `ALL (true)` policy on `pyq_processing_jobs` and replaces with `is_admin(current_user_profile_id())`; verified in `BATCH-A-2`. |
| `TB-SEC-P0-003` | **PASS (Local) / UNVERIFIED (Live DB Exec)** | `2026112902` restricts `question_attempts` `INSERT` to `authenticated` + `user_id = current_user_profile_id()` + published question; verified in `BATCH-A-2`. |
| `TB-SEC-P0-004` | **PASS (Local) / UNVERIFIED (Live DB Exec)** | `2026112903` drops `documents_read_authenticated` & `CA bucket read authenticated` and updates storage admin policies to `current_user_profile_id()`; verified in `BATCH-A-3`. |
| `TB-SEC-P0-005` | **PASS (Local) / UNVERIFIED (Live DB Exec)** | `2026112904` revokes `SELECT` on `correct_option`, `explanation`, `explanation_hi`, `explanation_image_path`, `ai_confidence` from `anon`/`authenticated`; `app/api/feed/route.ts` updated; verified in `BATCH-A-4` & `BATCH-A-7`. |
| `TB-SEC-P1-001` | **PASS (Local) / UNVERIFIED (Live DB Exec)** | `2026112905` sets `security_invoker = true` on `v_admin_questions_status` and revokes `anon`/`authenticated`; verified in `BATCH-A-5`. |
| `TB-P0-002` | **PASS** | `authGuard.ts`, `middleware.ts`, `app/admin/layout.tsx`, `app/admin/mfa-setup/page.tsx` fail closed for unverified Clerk 2FA; `clerkMfa.ts` checks `Number.isFinite(secondFactorAge) && secondFactorAge >= 0`; `adminClerkMfa.test.ts` (17/17) + `BATCH-A-6` pass. |

## 2. Reconciliation of All 13 Mutable `search_path` Functions
- **5 Dropped (`2026112901`):** `get_profile_for_test`, `reset_profile_for_test`, `save_user_onboarding_profile_for_test`, `set_profile_target_exams_for_test`, `start_test_attempt_for_test`.
- **8 Pinned (`2026112905`):** `format_pyq_paper_admin_code`, `format_question_admin_code`, `protect_root_super_admin`, `trg_assign_pyq_paper_admin_code`, `trg_assign_question_admin_code`, `trg_fn_enforce_mock_test_question_exam`, `trg_fn_enforce_practice_set_question_exam`, `trg_guard_admin_codes`.
- **Total Reconciled:** **13/13** (plus `trg_enqueue_question_revision` standardized to `public, pg_temp`).

## 3. Clerk `factorVerificationAge` Semantics Verification
Verified in `node_modules/@clerk/backend` and `@clerk/shared`: `factorVerificationAge` is `[firstFactorAgeMinutes, secondFactorAgeMinutes]` where `-1` indicates unverified and `>= 0` indicates minutes elapsed since verification (`null` when absent). `hasVerifiedClerkSecondFactor` in `lib/admin/clerkMfa.ts` now checks `typeof secondFactorAge === 'number' && Number.isFinite(secondFactorAge) && secondFactorAge >= 0`, failing closed on `null`, `undefined`, `-1`, `NaN`, and `Infinity`.
