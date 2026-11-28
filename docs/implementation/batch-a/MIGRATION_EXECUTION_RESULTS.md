# Batch A — Migration Execution & Hygiene Results

**Date:** 2026-11-29  
**Branch:** `fix/batch-a-emergency-security`

## 1. Legacy Rollback Hazard Resolution

- **Finding:** `supabase/migrations/20261002_admin_identity_bridge_rollback.sql` resided inside `supabase/migrations/`.
- **Production Status (`fgeynvegdligvuqwprks`):** Verified via `list_migrations` that `20261002_admin_identity_bridge_rollback` is **NOT** in `supabase_migrations.schema_migrations` (latest applied migration is `20260924030511` / `20261002_admin_identity_bridge`).
- **Risk if left in `supabase/migrations/`:** Executing `supabase db push` or `supabase migration up` would apply the rollback script, repointing `admin_users` and `admin_activity_logs` foreign keys back to `auth.users(id)` and reverting `is_super_admin` / `log_admin_activity` away from `public.profiles` (breaking Clerk-bridged admins).
- **Action Taken:** Relocated to `supabase/recovery/legacy/20261002_admin_identity_bridge_rollback.sql`.
- **Regression Guard:** Updated `BATCH-A-8` in `lib/utils/__tests__/batchAEmergencySecurity.test.ts` and added a CI check in `.github/workflows/ci.yml` to fail if any `*rollback*` file exists in `supabase/migrations/`.

## 2. Batch A Forward Migrations Inventory

| Migration | Target Issues | Local Static Check | Isolated DB Execution | Production Execution |
| --- | --- | --- | --- | --- |
| `2026112901_drop_test_rpcs_and_revoke_anon_definer.sql` | `TB-SEC-P0-001` | Pass (`BATCH-A-1`) | **UNVERIFIED (BLOCKED)** | Not Applied |
| `2026112902_harden_pyq_jobs_and_question_attempts_rls.sql` | `TB-SEC-P0-002`, `TB-SEC-P0-003` | Pass (`BATCH-A-2`) | **UNVERIFIED (BLOCKED)** | Not Applied |
| `2026112903_harden_storage_buckets_rls.sql` | `TB-SEC-P0-004` | Pass (`BATCH-A-3`) | **UNVERIFIED (BLOCKED)** | Not Applied |
| `2026112904_restrict_question_answer_confidentiality.sql` | `TB-SEC-P0-005` | Pass (`BATCH-A-4`) | **UNVERIFIED (BLOCKED)** | Not Applied |
| `2026112905_harden_views_and_function_search_paths.sql` | `TB-SEC-P1-001`, mutable `search_path` | Pass (`BATCH-A-5`) | **UNVERIFIED (BLOCKED)** | Not Applied |

**Why Isolated DB Execution is UNVERIFIED:** No Docker/container runtime, no local PostgreSQL binary, `supabase/config.toml` is absent, disk space is 2.0 GiB free, and no active staging Supabase project is available without manual user action (`TESTING_INFRASTRUCTURE_STATUS.md`). Production `fgeynvegdligvuqwprks` and inactive `rauydmmkezymesblrojo` were intentionally left untouched.

### Read-Only Production Compatibility Check (`fgeynvegdligvuqwprks`)
Verified via read-only `pg_proc`, `pg_policies`, and `pg_class` inspection on `fgeynvegdligvuqwprks`:
- All 5 `*_for_test` functions exist with exact signatures matching `2026112901`.
- All 8 student lifecycle RPCs exist with exact signatures matching `2026112901`.
- All 8 mutable `search_path` functions in `2026112905` exist with `proconfig = null` and exact matching signatures.
- Target policies on `public.pyq_processing_jobs`, `public.question_attempts`, and `storage.objects` (`documents_read_authenticated`, `CA bucket read authenticated`, `exam_guides_admin_storage`) exist as expected by `2026112902` and `2026112903`.
- `public.v_admin_questions_status` exists with `reloptions = null` (`security_invoker` unset).

## 3. Recovery Script Safety Verification (`supabase/recovery/batch-a/`)

- `2026112901_drop_test_rpcs_and_revoke_anon_definer_rollback.sql`: **Corrected** in this phase to remove `anon` from `GRANT EXECUTE` (grants `TO authenticated` only; never restores `*_for_test` RPCs or `anon` access).
- `2026112902_harden_pyq_jobs_and_question_attempts_rls_rollback.sql`: Verified safe (never restores `{public}` `true` policy on `pyq_processing_jobs`).
- `2026112903_harden_storage_buckets_rls_rollback.sql`: Verified safe (never re-opens blanket `documents` or `CA` bucket reads).
- `2026112904_restrict_question_answer_confidentiality_rollback.sql`: Re-grants `SELECT (correct_option, explanation, ...)` to `anon, authenticated`; **forward-fix is strongly preferred** over running this rollback because running it re-exposes `TB-SEC-P0-005`.
- `2026112905_harden_views_and_function_search_paths_rollback.sql`: Resets `security_invoker` on `v_admin_questions_status` and `search_path` on 8 functions; use only if an incident requires temporary compatibility while preparing a forward-fix.
