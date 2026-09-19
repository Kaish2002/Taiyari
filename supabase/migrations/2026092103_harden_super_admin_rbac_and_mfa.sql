-- ==============================================================================
-- 2026092103_harden_super_admin_rbac_and_mfa.sql
-- Hardens TaiyariBook Admin RBAC & MFA Architecture
-- 1. Updates is_admin() to strictly check admin_users table (eliminating loose profiles.role fallback)
-- 2. Adds RLS policy permitting authenticated users to query their own admin_users record
-- 3. Reconciles orphaned profiles.role records back to 'user'
-- 4. Cleans up stale unverified factors from non-admin testing while preserving Super Admin factor
-- ==============================================================================

-- 1. Update public.is_admin function:
-- Sole authoritative sources: Primary Super Admin or active admin_users entry
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF check_user_id IS NULL THEN
    RETURN false;
  END IF;

  -- 1. Super admin check (email or super_admin role)
  IF public.is_super_admin(check_user_id) THEN
    RETURN true;
  END IF;

  -- 2. Active record in admin_users with administrative role
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'admin_users'
  ) THEN
    RETURN EXISTS (
      SELECT 1 FROM public.admin_users
      WHERE user_id = check_user_id 
        AND status = 'active'
        AND role_id IN ('super_admin', 'admin', 'moderator')
    );
  END IF;

  RETURN false;
END;
$$;

-- Grant execution to authenticated role
REVOKE EXECUTE ON FUNCTION public.is_admin(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated, service_role;

-- 2. RLS policy on admin_users allowing users to inspect their own admin record
DROP POLICY IF EXISTS "Users read own admin_user" ON public.admin_users;
CREATE POLICY "Users read own admin_user" ON public.admin_users
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- 3. Reconcile orphaned profile roles back to 'user'
-- If a profile has role = 'admin' but no active admin_users row and is not the Super Admin, demote to 'user'
UPDATE public.profiles
SET role = 'user', updated_at = now()
WHERE role = 'admin'
  AND id NOT IN (
    SELECT user_id FROM public.admin_users WHERE status = 'active'
  )
  AND LOWER(email) != 'kaishmd2002@gmail.com';

-- 4. Clean up any unverified factor from the non-admin repro session (ad06702a-c02b-4c33-a2fe-9c2f478642fc)
DELETE FROM auth.mfa_factors 
WHERE id = 'ad06702a-c02b-4c33-a2fe-9c2f478642fc' 
  AND status = 'unverified';
