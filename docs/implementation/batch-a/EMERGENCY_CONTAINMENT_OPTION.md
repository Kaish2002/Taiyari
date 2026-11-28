# Option B — Minimal Emergency DB Permission Containment

**Status:** READY FOR EXPLICIT USER APPROVAL — NOT EXECUTED  
**Separation Notice:** This is a minimal emergency containment subset, kept strictly separate from the full 5-migration Batch A release (`2026112901`–`2026112905`).

> [!CAUTION]
> Option A (full Batch A migrations verified in isolated PostgreSQL first) is strongly preferred. Execute Option B only if the project owner explicitly approves immediate minimal production containment ahead of full Batch A verification.

## 1. Exact Affected Objects, Existing vs Proposed Permissions (Verified Against `fgeynvegdligvuqwprks`)

| Issue | DB Object | Existing Effective Permission (Prod) | Proposed Restricted Permission | Dependencies & App Impact | Temporary Restrictions & Verification |
| --- | --- | --- | --- | --- | --- |
| `TB-SEC-P0-001` | 5 `*_for_test` RPCs (`get_profile_for_test`, `reset_profile_for_test`, `save_user_onboarding_profile_for_test`, `set_profile_target_exams_for_test`, `start_test_attempt_for_test`) | `SECURITY DEFINER`, `EXECUTE` granted to `PUBLIC`, `anon`, `authenticated` | `DROP FUNCTION IF EXISTS ...` | None in production app routes | Verify `pg_proc` count = `0` |
| `TB-SEC-P0-001` | 5 student CBT RPCs (`start_test_attempt`, `get_attempt_questions`, `save_test_answer`, `submit_test_attempt`, `get_attempt_percentile`) | `EXECUTE` granted to `anon` and `authenticated` | `REVOKE EXECUTE ... FROM anon, PUBLIC` (retain `authenticated`) | Client-side CBT calls lacking Clerk JWT (`TB-P0-001`, Batch B) already fail auth checks | Anonymous users cannot invoke CBT RPCs; verify `has_function_privilege('anon', ..., 'EXECUTE') = false` |
| `TB-SEC-P0-005` | `public.questions` (`correct_option`, `explanation`, `explanation_hi`, `explanation_image_path`, `ai_confidence`) | `SELECT`, `INSERT`, `UPDATE`, `REFERENCES` granted to `anon` and `authenticated` | `REVOKE SELECT (...) ON public.questions FROM anon, authenticated` | Pair with `/api/feed` (`app/api/feed/route.ts`) which omits these columns | Direct PostgREST queries requesting `correct_option` fail; verify `information_schema.column_privileges` |
| `TB-SEC-P0-002` | `public.pyq_processing_jobs` | Policy `"Allow service and admin manage PYQ processing jobs"` grants `ALL` to `{public}` (`qual=true`, `with_check=true`) | Drop that policy; create admin-only policy using `is_admin(current_user_profile_id())` | Admin PYQ routes use service role / admin session | Non-admins cannot read/mutate PYQ jobs; verify `pg_policies` |
| `TB-SEC-P1-001` | `public.v_admin_questions_status` | `reloptions = null` (`security_invoker = false`), `SELECT` granted to `anon` & `authenticated` | `ALTER VIEW ... SET (security_invoker = true); REVOKE ALL ... FROM anon, authenticated, PUBLIC;` | Used only by admin/service-role callers | Anonymous/student view reads blocked; verify `pg_class.reloptions` |

## 2. Proposed Minimal Containment SQL (Requires Explicit Approval)

```sql
BEGIN;

-- 1. TB-SEC-P0-001
DROP FUNCTION IF EXISTS public.start_test_attempt_for_test(uuid, uuid);
DROP FUNCTION IF EXISTS public.get_attempt_questions_for_test(uuid, uuid);
DROP FUNCTION IF EXISTS public.save_test_answer_for_test(uuid, uuid, uuid, text, integer, boolean);
DROP FUNCTION IF EXISTS public.submit_test_attempt_for_test(uuid, uuid, jsonb);
DROP FUNCTION IF EXISTS public.get_attempt_percentile_for_test(uuid, uuid);

REVOKE EXECUTE ON FUNCTION public.start_test_attempt(uuid) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_attempt_questions(uuid) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.save_test_answer(uuid, uuid, text, integer, boolean) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.submit_test_attempt(uuid, jsonb) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_attempt_percentile(uuid) FROM anon, PUBLIC;

-- 2. TB-SEC-P0-005
REVOKE SELECT (
  correct_option,
  explanation,
  explanation_hi,
  explanation_image_path,
  ai_confidence
) ON public.questions FROM anon, authenticated;

-- 3. TB-SEC-P0-002
DROP POLICY IF EXISTS "Allow service and admin manage PYQ processing jobs" ON public.pyq_processing_jobs;
CREATE POLICY "Admins manage pyq_processing_jobs"
  ON public.pyq_processing_jobs
  FOR ALL
  TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- 4. TB-SEC-P1-001
ALTER VIEW public.v_admin_questions_status SET (security_invoker = true);
REVOKE ALL ON public.v_admin_questions_status FROM anon, authenticated, PUBLIC;

COMMIT;
```

## 3. Secure Recovery Method
- **Never** recreate `*_for_test` RPCs or grant `EXECUTE` on student RPCs back to `anon`.
- **Never** restore `{public}` `qual=true` on `public.pyq_processing_jobs`.
- If a legitimate authenticated flow breaks, issue a targeted **forward-fix** migration (or authenticated-only RPC wrapper) rather than re-opening `anon` or `{public}` permissions.
