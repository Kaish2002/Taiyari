# Batch A — Isolated Database Test Results

**Environment Check:**
- `supabase` CLI: `/opt/homebrew/bin/supabase` (installed)
- `docker`: **not found** (`DOCKER_RUNNING=false`)
- Staging Supabase project (`rauydmmkezymesblrojo`): **`INACTIVE`**
- Production Supabase project (`fgeynvegdligvuqwprks`): **Read-only inspection only** (never mutated)

**Outcome:** All 14 live PostgreSQL execution checks (anon RPC denial, cross-user profile isolation, `question_attempts` impersonation, `pyq_processing_jobs` mutation denial, `storage.objects` private read denial, `questions.correct_option` denial, `v_admin_questions_status` denial) are **`UNVERIFIED`** due to the absence of local Docker or an active staging database.

**Local Contract & Security Regression Tests (Executed):**
- `batchAEmergencySecurity.test.ts` (8/8 pass) + `adminClerkMfa.test.ts` (17/17 pass) + `securityRegressionP0.test.ts` (14/14 pass) + `securityRegressionP1.test.ts` (7/7 pass) = **46/46 PASS** (`SEC_EXIT=0`).
