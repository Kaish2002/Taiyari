'use client';

import { useEffect, useState } from 'react';
import type { ExamRow } from '@/lib/onboarding/targets';
import { supabase } from '@/lib/supabase/client';
import { isUuid } from '@/lib/utils/personalization';

/** Every exam is fetched once per visit. Null means that the exam no longer exists. */
const known = new Map<string, ExamRow | null>();

/** The exams behind the ids among a student's stored exams. Null while they load. */
export function useExamRows(stored: readonly string[] | null | undefined): ExamRow[] | null {
  const ids = (stored ?? []).filter(isUuid);
  const key = ids.join();
  const [settledKey, setSettledKey] = useState('');

  useEffect(() => {
    const missing = key.split(',').filter((id) => id && !known.has(id));
    if (missing.length === 0) return;
    let isCurrent = true;
    supabase
      .from('exams')
      .select('id, name, slug, category:exam_categories(slug)')
      .in('id', missing)
      .then(({ data }) => {
        const rows = data as unknown as ExamRow[] | null;
        if (rows) missing.forEach((id) => known.set(id, rows.find((exam) => exam.id === id) ?? null));
        if (isCurrent) setSettledKey(key);
      });
    return () => { isCurrent = false; };
  }, [key]);

  if (settledKey !== key && ids.some((id) => !known.has(id))) return null;
  return ids.map((id) => known.get(id)).filter((exam): exam is ExamRow => Boolean(exam));
}
