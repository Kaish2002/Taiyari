-- ==============================================================================
-- 20260904_phase3b_daily_study_plan.sql
-- Phase 3B: Personalized Daily Study Plan ("Today's Target")
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.daily_study_plan_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_date DATE NOT NULL,
  task_key TEXT NOT NULL,
  task_type TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_daily_study_plan_user_date_task UNIQUE (user_id, plan_date, task_key)
);

CREATE INDEX IF NOT EXISTS idx_daily_tasks_user_date 
ON public.daily_study_plan_tasks(user_id, plan_date);

ALTER TABLE public.daily_study_plan_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users select own daily tasks" ON public.daily_study_plan_tasks;
CREATE POLICY "Users select own daily tasks" ON public.daily_study_plan_tasks
FOR SELECT TO authenticated
USING ((auth.uid() = user_id) OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Users insert own daily tasks" ON public.daily_study_plan_tasks;
CREATE POLICY "Users insert own daily tasks" ON public.daily_study_plan_tasks
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own daily tasks" ON public.daily_study_plan_tasks;
CREATE POLICY "Users update own daily tasks" ON public.daily_study_plan_tasks
FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own daily tasks" ON public.daily_study_plan_tasks;
CREATE POLICY "Users delete own daily tasks" ON public.daily_study_plan_tasks
FOR DELETE TO authenticated
USING (auth.uid() = user_id);

GRANT ALL ON public.daily_study_plan_tasks TO authenticated;
