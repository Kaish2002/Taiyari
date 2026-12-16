-- =============================================================================
-- Student-side hardening
-- =============================================================================
-- 1. get_personalized_feed(p_user_id, ...) skipped its cross-user check when
--    the caller was anonymous, so a logged-out visitor could request a feed
--    shaped by any student's weak topics. Every caller in the app is signed
--    in (/api/feed with the Clerk token, practice page), so anon loses access.
--
-- 2. Support tickets are now created by POST /api/support (service role,
--    rate limited, size checked). Direct browser inserts are no longer used,
--    so the INSERT policy is removed to stop scripted spam via the REST API.
--    RUN THIS AFTER the app version with /api/support is deployed.
-- Safe to re-run.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION public.get_personalized_feed(uuid, integer, uuid) FROM anon;

DROP POLICY IF EXISTS "support_insert" ON public.support_requests;
