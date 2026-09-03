-- ==============================================================================
-- 20260904_admin_rbac_and_hero_cms.sql
-- TaiyariBook Admin RBAC, Hero CMS, Website Customization & Audit Logging
-- ==============================================================================

-- 1. ADMIN ROLES
CREATE TABLE IF NOT EXISTS public.admin_roles (
  id TEXT PRIMARY KEY, -- 'super_admin', 'admin', 'moderator'
  name TEXT NOT NULL,
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. ADMIN PERMISSIONS
CREATE TABLE IF NOT EXISTS public.admin_permissions (
  id TEXT PRIMARY KEY,
  module TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. ROLE-PERMISSION MAPPING
CREATE TABLE IF NOT EXISTS public.admin_role_permissions (
  role_id TEXT NOT NULL REFERENCES public.admin_roles(id) ON DELETE CASCADE,
  permission_id TEXT NOT NULL REFERENCES public.admin_permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);

-- 4. ADMIN USERS (Explicit administrative staff accounts separated from public students)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  email TEXT NOT NULL,
  role_id TEXT NOT NULL REFERENCES public.admin_roles(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'invited')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. HOME HERO SLIDES CMS
CREATE TABLE IF NOT EXISTS public.home_hero_slides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  description TEXT,
  slide_type TEXT NOT NULL DEFAULT 'custom' CHECK (slide_type IN ('mock_test', 'youtube', 'live_promo', 'custom', 'banner')),
  badge_text TEXT,
  image_url TEXT,
  mobile_image_url TEXT,
  bg_gradient TEXT DEFAULT 'from-brand-950 via-slate-900 to-slate-900',
  cta_primary_label TEXT,
  cta_primary_url TEXT,
  cta_primary_target TEXT NOT NULL DEFAULT '_self' CHECK (cta_primary_target IN ('_self', '_blank')),
  cta_secondary_label TEXT,
  cta_secondary_url TEXT,
  cta_secondary_target TEXT NOT NULL DEFAULT '_self' CHECK (cta_secondary_target IN ('_self', '_blank')),
  video_url TEXT,
  extra_data JSONB DEFAULT '{}'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'scheduled', 'archived')),
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. WEBSITE SETTINGS & CUSTOMIZATION
CREATE TABLE IF NOT EXISTS public.website_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. ADMIN ACTIVITY & AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_admin_users_role_id ON public.admin_users(role_id);
CREATE INDEX IF NOT EXISTS idx_admin_users_status ON public.admin_users(status);
CREATE INDEX IF NOT EXISTS idx_home_hero_slides_status_order ON public.home_hero_slides(status, display_order);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_created_at ON public.admin_activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_actor ON public.admin_activity_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_entity ON public.admin_activity_logs(entity_type, entity_id);

-- ==============================================================================
-- 8. SECURITY HELPER FUNCTIONS
-- ==============================================================================

-- A. is_super_admin: checks if user is kaishmd2002@gmail.com OR has role 'super_admin'
CREATE OR REPLACE FUNCTION public.is_super_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF check_user_id IS NULL THEN
    RETURN false;
  END IF;

  -- 1. Check primary super admin email directly from auth.users or profiles
  IF EXISTS (
    SELECT 1 FROM auth.users 
    WHERE id = check_user_id AND LOWER(email) = 'kaishmd2002@gmail.com'
  ) THEN
    RETURN true;
  END IF;

  -- 2. Check active super_admin role in admin_users
  RETURN EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = check_user_id AND role_id = 'super_admin' AND status = 'active'
  );
END;
$$;

-- B. is_admin: backward-compatible check (checks admin_users OR profiles.role = 'admin')
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF check_user_id IS NULL THEN
    RETURN false;
  END IF;

  -- 1. Super admin always returns true
  IF public.is_super_admin(check_user_id) THEN
    RETURN true;
  END IF;

  -- 2. Check active administrative account in admin_users
  IF EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = check_user_id AND status = 'active'
  ) THEN
    RETURN true;
  END IF;

  -- 3. Backward-compatibility: Check profiles.role = 'admin'
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = check_user_id AND role = 'admin'
  );
END;
$$;

-- C. has_permission: Granular capability checker
CREATE OR REPLACE FUNCTION public.has_permission(check_user_id UUID, req_permission TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role TEXT;
BEGIN
  IF check_user_id IS NULL OR req_permission IS NULL THEN
    RETURN false;
  END IF;

  -- 1. Super admin has unrestricted permission for everything
  IF public.is_super_admin(check_user_id) THEN
    RETURN true;
  END IF;

  -- 2. Get role from active admin_users
  SELECT role_id INTO v_role
  FROM public.admin_users
  WHERE user_id = check_user_id AND status = 'active';

  IF v_role IS NULL THEN
    -- Fallback for legacy profile admin: grant default admin permissions
    IF EXISTS (SELECT 1 FROM public.profiles WHERE id = check_user_id AND role = 'admin') THEN
      v_role := 'admin';
    ELSE
      RETURN false;
    END IF;
  END IF;

  -- 3. Check role-permission mapping
  RETURN EXISTS (
    SELECT 1 FROM public.admin_role_permissions
    WHERE role_id = v_role AND permission_id = req_permission
  );
END;
$$;

-- D. log_admin_activity helper function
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
  IF v_actor_id IS NOT NULL THEN
    SELECT email INTO v_actor_email FROM auth.users WHERE id = v_actor_id;
  END IF;

  INSERT INTO public.admin_activity_logs (
    actor_id,
    actor_email,
    action,
    entity_type,
    entity_id,
    metadata
  ) VALUES (
    v_actor_id,
    COALESCE(v_actor_email, 'system'),
    p_action,
    p_entity_type,
    p_entity_id,
    p_metadata
  ) RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$;

-- ==============================================================================
-- 9. SEED DEFAULT ROLES & PERMISSIONS
-- ==============================================================================

-- Insert system roles
INSERT INTO public.admin_roles (id, name, description, is_system)
VALUES
  ('super_admin', 'Super Administrator', 'Full unrestricted platform access, administrator management, security and database controls.', true),
  ('admin', 'Administrator', 'Full operational, website, and content management privileges.', true),
  ('moderator', 'Moderator', 'Curate content, questions, study materials, live forms, and resolve support reports.', true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description;

-- Insert permissions
INSERT INTO public.admin_permissions (id, module, name, description)
VALUES
  ('manage_hero', 'website', 'Manage Home Hero CMS', 'Create, edit, duplicate, reorder, and publish home page carousel slides.'),
  ('manage_settings', 'website', 'Manage Website Settings', 'Configure general website settings, SEO meta, and official social channels.'),
  ('manage_content', 'content', 'Manage Content Repositories', 'Manage mock tests, practice sets, pyqs, and daily current affairs.'),
  ('manage_questions', 'content', 'Manage Question Bank', 'Create, edit, delete, and bulk import questions with LaTeX math support.'),
  ('manage_exams', 'exams', 'Manage Exams & Taxonomy', 'Configure exams, categories, stages, sections, and taxonomy topics.'),
  ('manage_recruitments', 'exams', 'Manage Live Government Forms', 'Track application deadlines, vacancies, admit cards, and results.'),
  ('manage_users', 'users', 'Manage Student Accounts', 'View student accounts, search aspirants, and inspect preparation statistics.'),
  ('manage_admins', 'access', 'Manage Admins & Moderators', 'Add, suspend, or change roles for administrative team members.'),
  ('manage_roles', 'access', 'Manage Roles & Permissions', 'Inspect and manage permission matrices for system roles.'),
  ('view_analytics', 'dashboard', 'View Platform Analytics', 'Inspect high-level KPIs, activity metrics, and retention statistics.'),
  ('manage_support', 'support', 'Manage Support & Reports', 'Review and resolve student inquiries and question error reports.')
ON CONFLICT (id) DO UPDATE SET
  module = EXCLUDED.module,
  name = EXCLUDED.name,
  description = EXCLUDED.description;

-- Assign permissions to super_admin (all permissions)
INSERT INTO public.admin_role_permissions (role_id, permission_id)
SELECT 'super_admin', id FROM public.admin_permissions
ON CONFLICT DO NOTHING;

-- Assign permissions to admin (all except manage_admins and manage_roles)
INSERT INTO public.admin_role_permissions (role_id, permission_id)
SELECT 'admin', id FROM public.admin_permissions
WHERE id NOT IN ('manage_admins', 'manage_roles')
ON CONFLICT DO NOTHING;

-- Assign permissions to moderator (operational content only)
INSERT INTO public.admin_role_permissions (role_id, permission_id)
VALUES
  ('moderator', 'manage_content'),
  ('moderator', 'manage_questions'),
  ('moderator', 'manage_recruitments'),
  ('moderator', 'manage_support'),
  ('moderator', 'view_analytics')
ON CONFLICT DO NOTHING;

-- ==============================================================================
-- 10. BOOTSTRAP PRIMARY SUPER ADMIN & BACKFILL EXISTING ADMINS
-- ==============================================================================

-- A. Bootstrap kaishmd2002@gmail.com as super_admin
DO $$
DECLARE
  v_user_id UUID;
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE LOWER(email) = 'kaishmd2002@gmail.com' LIMIT 1;
  
  IF v_user_id IS NOT NULL THEN
    INSERT INTO public.admin_users (user_id, email, role_id, status)
    VALUES (v_user_id, 'kaishmd2002@gmail.com', 'super_admin', 'active')
    ON CONFLICT (user_id) DO UPDATE SET
      role_id = 'super_admin',
      status = 'active',
      updated_at = now();

    -- Ensure profiles also has role = 'admin'
    UPDATE public.profiles SET role = 'admin' WHERE id = v_user_id;
  END IF;
END $$;

-- B. Backfill existing admins from public.profiles into admin_users (role = 'admin')
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT p.id as user_id, p.email 
    FROM public.profiles p
    JOIN auth.users u ON u.id = p.id
    WHERE p.role = 'admin' AND LOWER(p.email) != 'kaishmd2002@gmail.com'
  ) LOOP
    INSERT INTO public.admin_users (user_id, email, role_id, status)
    VALUES (r.user_id, r.email, 'admin', 'active')
    ON CONFLICT (user_id) DO NOTHING;
  END LOOP;
END $$;

-- ==============================================================================
-- 11. SEED DEFAULT PRODUCTION HOME HERO SLIDES
-- ==============================================================================

INSERT INTO public.home_hero_slides (
  title,
  subtitle,
  description,
  slide_type,
  badge_text,
  bg_gradient,
  cta_primary_label,
  cta_primary_url,
  cta_secondary_label,
  cta_secondary_url,
  display_order,
  status,
  extra_data
)
VALUES
  (
    'Ace Competitive Exams with Real CBT Engine',
    'Comprehensive All-India Mock Tests & Shift PYQs',
    'Simulate official CBT examination patterns with sectional timing, instant scoring, and accurate negative marking.',
    'mock_test',
    'LIVE CBT PLATFORM',
    'from-brand-950 via-slate-900 to-slate-900',
    'Explore Mock Tests →',
    '/mock-tests',
    'Browse Previous Papers',
    '/pyqs',
    1,
    'published',
    '{
      "targetExam": "SSC CGL",
      "stats": [
        {"title": "100%", "subtitle": "TCS CBT Pattern"},
        {"title": "Instant", "subtitle": "AIR & Analytics"},
        {"title": "Free", "subtitle": "Daily Practice Sets"}
      ]
    }'::jsonb
  ),
  (
    'Latest Exam Preparation Videos & Analysis',
    'Channel: TaiyariBook TV',
    'Watch exam strategy, PYQ analysis, current affairs, preparation guidance and other useful content from TaiyariBook.',
    'youtube',
    'CHANNEL: TAIYARIBOOK TV',
    'from-rose-950 via-slate-900 to-slate-900',
    'Watch on YouTube →',
    'https://www.youtube.com/@Taiyaribookofficial',
    'Explore TaiyariBook',
    '/pyqs',
    2,
    'published',
    '{
      "channelName": "TaiyariBook TV",
      "stats": [
        {"title": "PYQ Analysis", "subtitle": "Shift-wise Video Walkthroughs"},
        {"title": "Exam Strategy", "subtitle": "Topper & Mentor Guides"},
        {"title": "Current Affairs", "subtitle": "Daily Crisp Visual Recaps"}
      ],
      "rightCard": {
        "badgeText": "Watch on YouTube",
        "channelTag": "TaiyariBook TV",
        "videoTitle": "Latest Exam Preparation Updates & PYQ Shift Strategy",
        "videoDescription": "In-depth breakdown of official question trends, weightage shifts, and scoring benchmarks.",
        "subTag": "⚡ Official Shift Breakdown",
        "duration": "18:42 min",
        "ctaLabel": "Watch on YouTube",
        "ctaHref": "https://www.youtube.com/@Taiyaribookofficial"
      }
    }'::jsonb
  ),
  (
    'Live Classes Built For Serious Aspirants',
    'Upcoming Special Masterclasses',
    'Join upcoming TaiyariBook live sessions covering current affairs, PYQs, exam strategy and high-yield topics.',
    'live_promo',
    'UPCOMING: LIVE SOON',
    'from-amber-950 via-slate-900 to-slate-900',
    'View Upcoming Sessions →',
    '/live-classes',
    'Explore Classes',
    '/exams',
    3,
    'published',
    '{
      "categoryTag": "Special Masterclass",
      "stats": [
        {"title": "Live Sessions", "subtitle": "Interactive Masterclasses"},
        {"title": "Expert Guidance", "subtitle": "Direct Mentor Doubt Clearing"},
        {"title": "Interactive Learning", "subtitle": "Live Quizzes & Speed Drills"}
      ],
      "rightCard": {
        "badgeText": "Live Soon",
        "sessionTag": "Special Masterclass",
        "sessionTitle": "UPSC Current Affairs Live Session",
        "sessionDescription": "Join upcoming TaiyariBook live sessions covering current affairs, PYQs, and exam strategy.",
        "statusTag": "Coming Soon",
        "scheduleText": "Schedule TBA",
        "ctaLabel": "View Details",
        "ctaHref": "/live-classes"
      }
    }'::jsonb
  )
ON CONFLICT DO NOTHING;

-- Seed default website_settings
INSERT INTO public.website_settings (key, value)
VALUES
  ('general', '{
    "siteTitle": "TaiyariBook",
    "tagline": "Prepare Smart. Practice More. Succeed.",
    "supportEmail": "support@taiyaribook.in",
    "announcementBanner": {
      "enabled": false,
      "text": "New SSC CGL 2024 Tier 1 Official Shift Tests are now live!",
      "link": "/mock-tests"
    }
  }'::jsonb),
  ('seo', '{
    "metaTitle": "TaiyariBook — India’s Dedicated Competitive Exam Preparation Platform",
    "metaDescription": "Practice verified shift PYQs, attempt realistic CBT mock tests, track live government exam notifications, and revise daily current affairs on TaiyariBook.",
    "ogImageUrl": "/og-image.png"
  }'::jsonb),
  ('social_links', '{
    "youtube": "https://www.youtube.com/@Taiyaribookofficial",
    "telegram": "https://t.me/taiyaribook",
    "twitter": "https://twitter.com/taiyaribook",
    "instagram": "https://instagram.com/taiyaribook"
  }'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- ==============================================================================
-- 12. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

-- Enable RLS
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_hero_slides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;

-- 1. admin_roles & permissions: readable by authenticated admins; manageable only by super_admin
CREATE POLICY "Admins read roles" ON public.admin_roles
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Super admin manage roles" ON public.admin_roles
  FOR ALL TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

CREATE POLICY "Admins read permissions" ON public.admin_permissions
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Super admin manage permissions" ON public.admin_permissions
  FOR ALL TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

CREATE POLICY "Admins read role_permissions" ON public.admin_role_permissions
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Super admin manage role_permissions" ON public.admin_role_permissions
  FOR ALL TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- 2. admin_users: readable by any admin; insert/update/delete only by super_admin
CREATE POLICY "Admins read admin_users" ON public.admin_users
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Super admin manage admin_users" ON public.admin_users
  FOR ALL TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- 3. home_hero_slides: public can read published slides; admins can manage
CREATE POLICY "Public read published hero slides" ON public.home_hero_slides
  FOR SELECT TO public
  USING (status = 'published');

CREATE POLICY "Admins manage hero slides" ON public.home_hero_slides
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_hero') OR public.is_admin(auth.uid()))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_hero') OR public.is_admin(auth.uid()));

-- 4. website_settings: public can read; admins with manage_settings can write
CREATE POLICY "Public read website_settings" ON public.website_settings
  FOR SELECT TO public
  USING (true);

CREATE POLICY "Admins manage website_settings" ON public.website_settings
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_settings') OR public.is_admin(auth.uid()))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_settings') OR public.is_admin(auth.uid()));

-- 5. admin_activity_logs: read by admins; insert by authenticated users via log_admin_activity
CREATE POLICY "Admins read activity logs" ON public.admin_activity_logs
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Authenticated insert activity logs" ON public.admin_activity_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));
