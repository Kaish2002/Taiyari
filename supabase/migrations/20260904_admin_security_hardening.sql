-- ============================================================================
-- TAIYARIBOOK POST-IMPLEMENTATION SECURITY HARDENING MIGRATION
-- Date: 2026-09-04
-- Purpose:
-- 1. Tighten RLS policies on home_hero_slides & website_settings (prevent moderator bypass)
-- 2. Add database trigger protecting primary super admin (kaishmd2002@gmail.com) from delete/demote/suspend
-- 3. Lock down log_admin_activity RPC (revoke anon access, assert is_admin)
-- 4. Add unique constraint on admin_users(LOWER(email))
-- ============================================================================

-- 1. HARDEN RLS ON home_hero_slides: REQUIRE manage_hero PERMISSION SPECIFICALLY
DROP POLICY IF EXISTS "Admins manage hero slides" ON public.home_hero_slides;
CREATE POLICY "Admins manage hero slides"
  ON public.home_hero_slides
  FOR ALL
  TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_hero'))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_hero'));

-- 2. HARDEN RLS ON website_settings: REQUIRE manage_settings PERMISSION SPECIFICALLY
DROP POLICY IF EXISTS "Admins manage website_settings" ON public.website_settings;
CREATE POLICY "Admins manage website_settings"
  ON public.website_settings
  FOR ALL
  TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_settings'))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_settings'));

-- 3. HARDEN log_admin_activity FUNCTION
CREATE OR REPLACE FUNCTION public.log_admin_activity(
  p_action TEXT,
  p_entity_type TEXT,
  p_entity_id TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_actor_email TEXT;
  v_log_id UUID;
BEGIN
  -- Strict security assert: Only authenticated administrators can log activity
  IF v_actor_id IS NULL OR NOT public.is_admin(v_actor_id) THEN
    RAISE EXCEPTION 'Unauthorized: Only authenticated administrators can record activity logs.';
  END IF;

  SELECT email INTO v_actor_email FROM auth.users WHERE id = v_actor_id;

  INSERT INTO public.admin_activity_logs (
    actor_id,
    actor_email,
    action,
    entity_type,
    entity_id,
    metadata
  ) VALUES (
    v_actor_id,
    COALESCE(v_actor_email, 'admin'),
    p_action,
    p_entity_type,
    p_entity_id,
    p_metadata
  ) RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$;

-- Revoke execute from public and anonymous users
REVOKE EXECUTE ON FUNCTION public.log_admin_activity FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_admin_activity TO authenticated, service_role;

-- 4. ROOT SUPER ADMIN IMMUTABILITY TRIGGER ON admin_users
CREATE OR REPLACE FUNCTION public.protect_root_super_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Prevent deletion of primary root super admin
  IF TG_OP = 'DELETE' THEN
    IF LOWER(OLD.email) = 'kaishmd2002@gmail.com' THEN
      RAISE EXCEPTION 'CRITICAL SECURITY VIOLATION: Primary Super Admin root account (kaishmd2002@gmail.com) cannot be deleted or removed from admin_users.';
    END IF;
    RETURN OLD;
  END IF;

  -- Prevent demotion, suspension, or email reassignment of primary root super admin
  IF TG_OP = 'UPDATE' THEN
    IF LOWER(OLD.email) = 'kaishmd2002@gmail.com' THEN
      IF NEW.role_id != 'super_admin' THEN
        RAISE EXCEPTION 'CRITICAL SECURITY VIOLATION: Primary Super Admin root account cannot be demoted from super_admin role.';
      END IF;
      IF NEW.status != 'active' THEN
        RAISE EXCEPTION 'CRITICAL SECURITY VIOLATION: Primary Super Admin root account cannot be suspended or deactivated.';
      END IF;
      IF LOWER(NEW.email) != 'kaishmd2002@gmail.com' THEN
        RAISE EXCEPTION 'CRITICAL SECURITY VIOLATION: Primary Super Admin email address cannot be changed.';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_root_super_admin ON public.admin_users;
CREATE TRIGGER trg_protect_root_super_admin
  BEFORE UPDATE OR DELETE ON public.admin_users
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_root_super_admin();

-- 5. UNIQUE INDEX ON admin_users LOWER(email)
CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_lower_email ON public.admin_users (LOWER(email));
