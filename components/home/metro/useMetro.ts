'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useClerk } from '@clerk/nextjs';
import type { MetroResponse } from '@/lib/metro/response';
import type { Stop } from '@/lib/metro/metroMap';
import { supabase } from '@/lib/supabase/client';
import { getEffectivePlanDate } from '@/lib/utils/dailyStudyPlan';

/** Maps seen since the site was opened, by student and exam. Back from a practice, the old map shows until the new one is there. */
let seen: Record<string, MetroResponse> = {};

/** The metro map of one exam with the student's answers. */
export function useMetro(exam: string | null, userId: string) {
  const clerk = useClerk();
  const session = useRef(clerk);
  session.current = clerk;
  const [loaded, setLoaded] = useState(seen);
  const [failed, setFailed] = useState<string | null>(null);
  const key = `${userId}/${exam}`;

  const put = useCallback((data: MetroResponse) => {
    seen = { ...seen, [key]: data };
    setLoaded(seen);
  }, [key]);

  const reload = useCallback(async () => {
    if (!exam) return;
    setFailed(null);
    const get = async (skipCache = false) => {
      // Clerk's session cookie lasts a minute. This renews it when needed and costs nothing otherwise.
      await session.current.session?.getToken({ skipCache });
      return fetch(`/api/user/metro?exam=${exam}`, { cache: 'no-store' });
    };
    try {
      let res = await get();
      if (res.status === 401) res = await get(true);
      if (!res.ok) throw new Error(`Status ${res.status}`);
      put(await res.json());
    } catch (err) {
      console.error('The metro map could not be loaded:', err);
      setFailed(exam);
    }
  }, [exam, put]);

  useEffect(() => { reload(); }, [reload]);

  // Answers given in another tab or on another device
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') reload(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [reload]);

  /** Ticks a chapter of a written paper, or takes the tick off. It goes back when it could not be stored. */
  const toggleTick = async (stop: Stop) => {
    const mark = (isTicked: boolean) => {
      const { map, ...rest } = seen[key];
      const stages = map.stages.map((stage) => ({ ...stage, lines: stage.lines.map((line) => ({ ...line, stops: line.stops.map((s) => (s.id === stop.id ? { ...s, isTicked } : s)) })) }));
      put({ ...rest, map: { ...map, stages } });
    };
    mark(!stop.isTicked);
    const task = { user_id: userId, task_type: 'chapter', task_key: `chapter_${stop.id}` };
    const { error } = stop.isTicked
      ? await supabase.from('daily_study_plan_tasks').update({ completed: false, completed_at: null }).match(task)
      : await supabase.from('daily_study_plan_tasks').upsert({ ...task, plan_date: getEffectivePlanDate(), completed: true, completed_at: new Date().toISOString() }, { onConflict: 'user_id,plan_date,task_key' });
    if (error) mark(stop.isTicked);
  };

  const data = loaded[key] ?? null;
  return { data, hasFailed: failed === exam && !data, reload, toggleTick };
}
