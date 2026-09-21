-- ==============================================================================
-- 20260926_harden_live_forms_security.sql
-- Security Hardening: Ensure strict publication gating on public.live_forms
--
-- P0 Finding 1: Live Forms RLS exposes unpublished/draft/archived rows.
-- 1. Ensure ROW LEVEL SECURITY is explicitly enabled on public.live_forms.
-- 2. Drop all previous variations of SELECT policies to eliminate overly permissive 'USING (true)' leaks.
-- 3. Enforce that unauthenticated (anon) and authenticated non-admin users can ONLY read published forms.
-- 4. Preserve full management rights exclusively for verified administrators.
-- ==============================================================================

-- 1. Explicitly enable Row Level Security
ALTER TABLE public.live_forms ENABLE ROW LEVEL SECURITY;

-- 2. Drop legacy or overly-permissive read policies
DROP POLICY IF EXISTS "Public read live_forms" ON public.live_forms;
DROP POLICY IF EXISTS "Allow public read live_forms" ON public.live_forms;
DROP POLICY IF EXISTS "Allow read for all on live_forms" ON public.live_forms;
DROP POLICY IF EXISTS "Admin manage live_forms" ON public.live_forms;

-- 3. Strict public read policy: published forms only (unless admin)
CREATE POLICY "Public read live_forms" ON public.live_forms
  FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    OR public.is_admin(auth.uid())
  );

-- 4. Administrator full management policy
CREATE POLICY "Admin manage live_forms" ON public.live_forms
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));
