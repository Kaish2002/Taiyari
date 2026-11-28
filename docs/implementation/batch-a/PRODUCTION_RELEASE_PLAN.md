# Batch A — Production Release Plan

**Date:** 2026-11-29  
**Branch:** `fix/batch-a-emergency-security`

## Option A — Full Batch A Release (Recommended)

1. **Provision Isolated DB (User Action):** Restore `rauydmmkezymesblrojo` (after confirming no unrelated data) OR create a new Free-tier staging project in `ap-northeast-1` OR install Docker Desktop and run `supabase start`.
2. **Staging Migration & DB Auth Tests:** Apply `2026112901`–`2026112905` to the isolated DB (confirming target != `fgeynvegdligvuqwprks`) and execute all 14 PostgreSQL authorization tests (`DATABASE_TEST_RESULTS.md`).
3. **CI Verification:** Push `fix/batch-a-emergency-security` to GitHub and verify `.github/workflows/ci.yml` passes `tsc --noEmit`, targeted security tests, and `npm run build`. (Resolve or triage pre-existing `DOCS-PUBLIC-1` in `npm test`.)
4. **Production Apply:** With explicit user approval, apply `2026112901`–`2026112905` to `fgeynvegdligvuqwprks` in a maintenance window, merge `fix/batch-a-emergency-security` -> `main`, and deploy to Vercel.
5. **Post-Deploy Smoke Checks:**
   - Verify unauthenticated access to `/admin` redirects to `/admin/mfa-setup` or sign-in.
   - Verify `/api/feed` returns 200 without `correct_option` or `explanation`.
   - Verify `anon` calls to `*_for_test` RPCs fail with function-not-found and `questions.correct_option` returns permission denied.

## Option B — Minimal Emergency Containment (Fallback)

If staging setup is delayed, request explicit user approval to execute `EMERGENCY_CONTAINMENT_OPTION.md` SQL on `fgeynvegdligvuqwprks` alongside deploying the Clerk Admin MFA (`middleware.ts`, `authGuard.ts`, `app/admin/layout.tsx`, `app/admin/mfa-setup/page.tsx`) and `/api/feed` code fixes.

## Rollback / Forward-Fix Policy
- **Prefer forward-fix migrations** over rollbacks.
- Never place rollback scripts in `supabase/migrations/`; keep them in `supabase/recovery/batch-a/` and `supabase/recovery/legacy/`.
- Never run `2026112904_..._rollback.sql` in production unless an emergency requires it, as it re-exposes `correct_option` (`TB-SEC-P0-005`).
