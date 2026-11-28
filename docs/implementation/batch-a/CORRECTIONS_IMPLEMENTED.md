# Batch A — Corrections Implemented During Independent Review

1. **Moved Batch A Rollback Scripts Out of `supabase/migrations/` (Critical Fix):**
   - **Defect Found:** Commit `23c45ca` placed 5 `*_rollback.sql` files directly inside `supabase/migrations/`, where Supabase CLI would auto-execute them immediately after the forward migrations and undo the security fixes.
   - **Correction:** Moved all 5 rollback scripts (`2026112901`..`2026112905`) to `supabase/recovery/batch-a/` and added `BATCH-A-8` regression test asserting zero Batch A rollback files exist in `supabase/migrations/`.
   - *(Note: Pre-existing historical `supabase/migrations/20261002_admin_identity_bridge_rollback.sql` remains flagged as a pre-Batch-A hazard outside Batch A scope.)*
2. **Hardened `hasVerifiedClerkSecondFactor` (`lib/admin/clerkMfa.ts:41`):**
   - Replaced `!Number.isNaN(secondFactorAge)` with `Number.isFinite(secondFactorAge)` to reject `Infinity`/`-Infinity` in addition to `NaN` and `-1`.
3. **Updated Documentation (`SECURITY_MIGRATION_PLAN.md`, `BACKUP_AND_RECOVERY_PLAN.md`):**
   - Updated rollback paths to `supabase/recovery/batch-a/`.
