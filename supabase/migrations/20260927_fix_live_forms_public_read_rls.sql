-- ==============================================================================
-- Migration: Grant execute on is_admin to anon and update public read policy
-- ==============================================================================

-- 1. Grant execute on public.is_admin to anon and authenticated
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO anon, authenticated;

-- 2. Ensure public read policy works seamlessly for unauthenticated visitors
DROP POLICY IF EXISTS "Public read live_forms" ON public.live_forms;

CREATE POLICY "Public read live_forms" ON public.live_forms
    FOR SELECT TO anon, authenticated
    USING (status = 'published' OR (auth.uid() IS NOT NULL AND is_admin(auth.uid())));
