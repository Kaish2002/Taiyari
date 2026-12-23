'use client';

import { useEffect, useState } from 'react';
import { getLiveFormLifecycleStatus } from '@/lib/live-forms/liveFormsService';
import type { ExamRow } from '@/lib/onboarding/targets';
import { supabase } from '@/lib/supabase/client';
import type { CurrentAffairsItem, LiveForm } from '@/lib/types';
import { getEffectivePlanDate } from '@/lib/utils/dailyStudyPlan';

interface HomeExtras {
  /** Null until they are loaded. */
  exams: ExamRow[] | null;
  /** Government forms that are open, the first last date first. */
  forms: LiveForm[];
  articles: CurrentAffairsItem[];
}

/**
 * What the signed-in home page shows around the map.
 * @param needsExams the student's card holds an exam by its id, which only the exam list can name
 */
export function useHomeExtras(needsExams: boolean): HomeExtras {
  const [exams, setExams] = useState<ExamRow[] | null>(null);
  const [extras, setExtras] = useState<Omit<HomeExtras, 'exams'>>({ forms: [], articles: [] });

  useEffect(() => {
    if (!needsExams) return;
    let isCurrent = true;
    supabase.from('exams').select('id, name, slug, category:exam_categories(slug)').eq('active', true)
      .then(({ data }) => { if (isCurrent) setExams((data ?? []) as unknown as ExamRow[]); });
    return () => { isCurrent = false; };
  }, [needsExams]);

  useEffect(() => {
    let isCurrent = true;
    const put = (part: Partial<typeof extras>) => { if (isCurrent) setExtras((all) => ({ ...all, ...part })); };
    supabase.from('live_forms').select('id, slug, title, category, vacancies, application_start_date, application_last_date, status, publication_status')
      .not('status', 'in', '("draft","archived")').not('publication_status', 'eq', 'draft').gte('application_last_date', getEffectivePlanDate()).order('application_last_date')
      .then(({ data }) => put({ forms: ((data ?? []) as unknown as LiveForm[]).filter((form) => getLiveFormLifecycleStatus(form).isOpen) }));
    supabase.from('current_affairs').select('*').eq('status', 'published').order('published_date', { ascending: false }).limit(6)
      .then(({ data }) => put({ articles: (data ?? []) as CurrentAffairsItem[] }));
    return () => { isCurrent = false; };
  }, []);

  return { ...extras, exams: needsExams ? exams : [] };
}
