import { supabase } from '@/lib/supabase/client';
import { guestCall } from '@/lib/guest/guestClient';
import { getExamSections, getExamTopicChildren } from '@/lib/taxonomy';
import type { PracticePlan } from './adaptive';

/** What a practice session covers. Empty parts mean "all". */
export interface PracticeScope {
  examId: string;
  stageId?: string | null;
  sectionId?: string | null;
  topicId?: string | null;
  subtopicId?: string | null;
  /** The topic's id in the older topic list, for questions that only have that one. */
  legacyTopicId?: string | null;
  /** Put topics the student is weak in first. */
  weakFirst?: boolean;
}

export async function getPracticePlan(scope: PracticeScope, asGuest: boolean): Promise<PracticePlan> {
  let topicIds: string[] | null = null;
  let sectionIds: string[] | null = null;
  if (scope.subtopicId) topicIds = [scope.subtopicId];
  else if (scope.topicId) topicIds = [scope.topicId, ...(await getExamTopicChildren(scope.topicId)).map((t) => t.id)];
  else if (scope.sectionId) sectionIds = [scope.sectionId];
  else if (scope.stageId) sectionIds = (await getExamSections(scope.examId, scope.stageId)).map((s) => s.id);

  const args = {
    p_exam_id: scope.examId,
    p_section_ids: sectionIds,
    p_topic_ids: topicIds,
    p_legacy_topic_id: scope.legacyTopicId || null,
    p_weak_first: Boolean(scope.weakFirst),
  };
  if (asGuest) return guestCall('practice_plan', args);
  const { data, error } = await supabase.rpc('practice_plan', args);
  if (error) throw new Error(error.message);
  return data as PracticePlan;
}
