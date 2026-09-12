-- ==============================================================================
-- MIGRATION: SEED LIVE NOTIFICATION STRIP IN WEBSITE SETTINGS
-- ==============================================================================

INSERT INTO public.website_settings (key, value)
VALUES (
  'live_notifications',
  '{
    "strip": {
      "enabled": true,
      "bgColor": "#0f172a",
      "borderColor": "#1e293b",
      "textColor": "#f8fafc",
      "accentColor": "#38bdf8",
      "borderRadius": "none",
      "height": "normal",
      "animationSpeed": "normal",
      "animationDirection": "left",
      "pauseOnHover": true,
      "showViewAll": true,
      "viewAllLabel": "View All Updates",
      "viewAllUrl": "/live-forms"
    },
    "badge": {
      "visible": true,
      "text": "LIVE",
      "icon": "zap",
      "bgColor": "#dc2626",
      "textColor": "#ffffff",
      "pulse": true
    },
    "items": [
      {
        "id": "notif-1",
        "text": "SSC CGL 2026 Official Notification: 14,500+ Vacancies Announced — Online Application Portal Open",
        "url": "/live-forms",
        "isExternal": false,
        "enabled": true,
        "important": true,
        "order": 1,
        "startDate": null,
        "endDate": null
      },
      {
        "id": "notif-2",
        "text": "UPSC Civil Services 2026 Prelims Exam Calendar & Application Schedule Released",
        "url": "/live-forms",
        "isExternal": false,
        "enabled": true,
        "important": false,
        "order": 2,
        "startDate": null,
        "endDate": null
      },
      {
        "id": "notif-3",
        "text": "New Shift PYQ Drill Sets with Step-by-Step Verified Solutions Added to Question Bank",
        "url": "/pyqs",
        "isExternal": false,
        "enabled": true,
        "important": false,
        "order": 3,
        "startDate": null,
        "endDate": null
      }
    ]
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;

-- Ensure policy allows admins with either manage_settings or manage_hero to update website_settings
DROP POLICY IF EXISTS "Admins manage website_settings" ON public.website_settings;
CREATE POLICY "Admins manage website_settings" ON public.website_settings
  FOR ALL TO authenticated
  USING (
    public.has_permission(auth.uid(), 'manage_settings') OR 
    public.has_permission(auth.uid(), 'manage_hero') OR 
    public.is_admin(auth.uid())
  )
  WITH CHECK (
    public.has_permission(auth.uid(), 'manage_settings') OR 
    public.has_permission(auth.uid(), 'manage_hero') OR 
    public.is_admin(auth.uid())
  );
