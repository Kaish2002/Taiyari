# Batch A — Backup & Recovery Plan

1. **Pre-Deployment Backup:** Before applying `2026112901`..`2026112905` to production (`fgeynvegdligvuqwprks`), take a full logical schema + data snapshot via `pg_dump` (or Supabase Dashboard backup).
2. **Paired Rollback Migrations:** Every Batch A migration has a corresponding `*_rollback.sql` stored outside `supabase/migrations/` in `supabase/recovery/batch-a/`:
   - `supabase/recovery/batch-a/2026112901_drop_test_rpcs_and_revoke_anon_definer_rollback.sql`
   - `supabase/recovery/batch-a/2026112902_harden_pyq_jobs_and_question_attempts_rls_rollback.sql`
   - `supabase/recovery/batch-a/2026112903_harden_storage_buckets_rls_rollback.sql`
   - `supabase/recovery/batch-a/2026112904_restrict_question_answer_confidentiality_rollback.sql`
   - `supabase/recovery/batch-a/2026112905_harden_views_and_function_search_paths_rollback.sql`
3. **Code Rollback:** Instant Vercel deployment rollback to commit `4c764c44c7ce0ef1302cf36937cf7d6d1f54cb14` on `main`.
