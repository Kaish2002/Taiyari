# Option B — Minimal Emergency DB Permission Containment

**Status:** DRAFT FOR EXPLICIT USER APPROVAL ONLY — NOT EXECUTED  
**When to use:** Only if restoring/creating an isolated staging database is delayed and immediate production risk reduction is explicitly approved by the project owner.

> [!CAUTION]
> Option A (full Batch A migrations verified on an isolated staging DB first) is strongly preferred. Option B is a narrow, reversible permission-containment subset targeting the highest-severity anonymous/public exposures (`TB-SEC-P0-001`, `TB-SEC-P0-002`, `TB-SEC-P0-003`, `TB-SEC-P0-005`, `TB-SEC-P1-001`).

## Proposed Minimal Containment SQL (Requires Explicit Approval)

```sql
BEGIN;

-- 1. TB-SEC-P0-001: Remove anonymous test RPCs and revoke anon EXECUTE on student lifecycle RPCs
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

-- 2. TB-SEC-P0-005: Revoke direct answer-key column reads from anon & authenticated
REVOKE SELECT (
  correct_option,
  explanation,
  explanation_hi,
  explanation_image_path,
  ai_confidence
) ON public.questions FROM anon, authenticated;

-- 3. TB-SEC-P0-002: Lock pyq_processing_jobs to admins only
DROP POLICY IF EXISTS "Allow all access" ON public.pyq_processing_jobs;
DROP POLICY IF EXISTS "Enable all access for all users" ON public.pyq_processing_jobs;
CREATE POLICY "Admins manage pyq_processing_jobs"
  ON public.pyq_processing_jobs
  FOR ALL
  TO authenticated
  USING (public.is_admin(public.current_user_profile_id()))
  WITH CHECK (public.is_admin(public.current_user_profile_id()));

-- 4. TB-SEC-P1-001: Restrict v_admin_questions_status view
ALTER VIEW public.v_admin_questions_status SET (security_invoker = true);
REVOKE ALL ON public.v_admin_questions_status FROM anon, authenticated, PUBLIC;

COMMIT;
```

## Functional Trade-offs & App Code Pairing
- Deploying `/api/feed` (`app/api/feed/route.ts`) together with Step 2 prevents public feed errors when `correct_option` is revoked.
- Note: Client-side CBT flows without Clerk JWT (`TB-P0-001`, Batch B) remain a separate issue; revoking `anon` on student RPCs prevents unauthenticated RPC abuse.
