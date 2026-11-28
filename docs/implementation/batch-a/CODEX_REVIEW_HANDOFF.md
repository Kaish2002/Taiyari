# Batch A — Codex Review Handoff

## Scope for Independent Verification
1. Inspect all 5 forward migrations (`supabase/migrations/2026112901`..`2026112905`) and 5 rollback scripts.
2. Inspect Clerk admin MFA fail-closed changes in `lib/pyq/authGuard.ts`, `middleware.ts`, `app/admin/layout.tsx`, `app/admin/mfa-setup/page.tsx`.
3. Inspect `app/api/feed/route.ts` removal of `correct_option` & `explanation` fields.
4. Run `node --test lib/utils/__tests__/batchAEmergencySecurity.test.ts lib/utils/__tests__/adminClerkMfa.test.ts lib/utils/__tests__/securityRegressionP0.test.ts lib/utils/__tests__/securityRegressionP1.test.ts` (expected: 45/45 pass).
5. Execute staging DB verification of all 14 Step-10 checks before approving production migration.

## Deferred to Subsequent Batches (Documented, Not Implemented Here)
- **Batch B:** `TB-P0-001` (Clerk JWT in `lib/supabase/client.ts`), `TB-P0-003` (Clerk onboarding bypass).
- **Batch C:** `TB-P1-005` (CSRF `{ request }` on all admin mutations), `TB-P1-004` (CSP), `TB-P1-006` (Upstash rate limit).
- **Batch D:** `TB-P1-001` (`DOCS-PUBLIC-1`), `TB-DB-P1-001` (missing columns), `.eslintrc.json`, CI.
- **Batch E–G:** `TB-P0-005`, `TB-P0-006`, `TB-P2-005` (CBT autosave).
