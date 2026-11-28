# Batch A — Production Release Plan (Do Not Execute Without Approval)

## 1. Pre-Deployment Requirements
1. Restore/activate isolated staging project (`rauydmmkezymesblrojo`) or run on Docker-enabled CI runner and execute all 14 Step-10 database security tests against `2026112901`..`2026112905`.
2. Take full `pg_dump` backup of production `fgeynvegdligvuqwprks`.
3. Confirm Primary Super Admin has an active 2FA factor enrolled (Clerk 2FA or Supabase AAL2).

## 2. Exact Production Migration & Deployment Sequence
1. Apply `supabase/migrations/2026112901_drop_test_rpcs_and_revoke_anon_definer.sql`
2. Apply `supabase/migrations/2026112902_harden_pyq_jobs_and_question_attempts_rls.sql`
3. Apply `supabase/migrations/2026112903_harden_storage_buckets_rls.sql`
4. Apply `supabase/migrations/2026112904_restrict_question_answer_confidentiality.sql`
5. Apply `supabase/migrations/2026112905_harden_views_and_function_search_paths.sql`
6. Merge `fix/batch-a-emergency-security` -> `main` and deploy to Vercel.

## 3. Post-Migration Verification & Secure Recovery
- Run Supabase Security Advisor (`get_advisors`) and verify 0 `*_for_test` functions, 0 `{public}` `true` policies, 0 `SECURITY DEFINER` views, and 0 mutable `search_path` functions.
- **Recovery:** Prefer forward-fix migrations; if emergency rollback is required, execute scripts from `supabase/recovery/batch-a/` in reverse order (`2026112905` -> `2026112901`) and roll back Vercel to `4c764c44c7ce0ef1302cf36937cf7d6d1f54cb14`.
