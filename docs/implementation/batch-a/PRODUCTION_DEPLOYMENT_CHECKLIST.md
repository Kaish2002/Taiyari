# Batch A — Production Deployment Checklist

- [ ] Obtain explicit user approval for production DB migration and Vercel deployment.
- [ ] Take pre-migration `pg_dump` backup of `fgeynvegdligvuqwprks`.
- [ ] Verify Primary Super Admin has an active 2FA/TOTP factor enrolled (Clerk 2FA or Supabase AAL2) before deploying MFA containment.
- [ ] Apply migrations in exact order (`2026112901` -> `2026112902` -> `2026112903` -> `2026112904` -> `2026112905`) to **staging** first and run the 14 staging RLS/RPC checks.
- [ ] Apply migrations `2026112901`..`2026112905` to production (`fgeynvegdligvuqwprks`).
- [ ] Re-run Supabase Security Advisor (`get_advisors`) and verify 0 `*_for_test` functions, 0 `{public}` `true` policies, 0 `SECURITY DEFINER` views, and 0 mutable `search_path` functions.
- [ ] Deploy `fix/batch-a-emergency-security` (merged to `main` after review) to Vercel.
- [ ] Verify `/`, `/exams`, `/live-forms`, `/api/feed`, and `/admin` MFA redirect in production.
