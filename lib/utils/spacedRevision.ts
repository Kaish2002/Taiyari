/**
 * TaiyariBook — Spaced Revision & Mistakes Engine
 * 
 * Core Learning Loop:
 * Wrong Answer -> Review -> Retry -> Evaluate -> Schedule Next Revision -> Repeat
 * 
 * Interval Schedule:
 * - Level 0: 1 day (First error)
 * - Level 1: 3 days (1st successful revision)
 * - Level 2: 7 days (2nd successful revision)
 * - Level 3: 14 days (3rd successful revision)
 * - Level 4: 30 days (4th successful revision)
 * - Level 5+: Mastered
 * Any failure: Resets to Level 0 (due in 1 day)
 */

import { supabase } from '@/lib/supabase/client';

export const REVISION_INTERVALS = [1, 3, 7, 14, 30] as const;

export interface UserQuestionRevision {
  id: string;
  user_id: string;
  question_id: string;
  revision_level: number;
  next_review_at: string;
  last_reviewed_at: string | null;
  last_result: boolean | null;
  times_reviewed: number;
  times_failed: number;
  mastered: boolean;
  created_at: string;
  updated_at: string;
}

export interface RevisionDueItem {
  revision_id: string;
  question_id: string;
  revision_level: number;
  next_review_at: string;
  times_failed: number;
  times_reviewed: number;
  mastered: boolean;
  question: {
    id: string;
    question_text: string;
    explanation: string;
    correct_option: string;
    difficulty?: string;
    subject?: { id: string; name: string };
    topic?: { id: string; name: string };
    exam?: { id: string; name: string; slug: string };
    options?: Array<{
      id?: string;
      option_key: string;
      option_text: string;
    }>;
  };
}

export interface RevisionStats {
  dueTodayCount: number;
  overdueCount: number;
  upcomingCount: number;
  repeatedMistakesCount: number;
  masteredCount: number;
  totalActiveCount: number;
  nextDueAt: string | null;
}

/**
 * Loads aggregated revision statistics for the student dashboard & revision center.
 * Uses indexed bounds to avoid historical table scans.
 */
export async function fetchRevisionStats(userId: string): Promise<RevisionStats> {
  const nowISO = new Date().toISOString();

  // Parallel count queries on user_question_revision using selective indexes
  const [dueRes, upcomingRes, repeatedRes, masteredRes] = await Promise.all([
    supabase
      .from('user_question_revision')
      .select('id, next_review_at', { count: 'exact' })
      .eq('user_id', userId)
      .eq('mastered', false)
      .lte('next_review_at', nowISO),
    supabase
      .from('user_question_revision')
      .select('id, next_review_at')
      .eq('user_id', userId)
      .eq('mastered', false)
      .gt('next_review_at', nowISO)
      .order('next_review_at', { ascending: true })
      .limit(1),
    supabase
      .from('user_question_revision')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('times_failed', 2),
    supabase
      .from('user_question_revision')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('mastered', true),
  ]);

  const dueItems = dueRes.data || [];
  const dueTodayCount = dueRes.count || dueItems.length;

  // Items due more than 24 hours ago are categorized as overdue
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const overdueCount = dueItems.filter((i) => i.next_review_at < oneDayAgo).length;

  const nextDueItem = upcomingRes.data?.[0];

  return {
    dueTodayCount,
    overdueCount,
    upcomingCount: (dueTodayCount === 0 && nextDueItem) ? 1 : 0,
    repeatedMistakesCount: repeatedRes.count || 0,
    masteredCount: masteredRes.count || 0,
    totalActiveCount: dueTodayCount,
    nextDueAt: nextDueItem?.next_review_at || null,
  };
}

/**
 * Fetches priority-ordered questions currently due for spaced revision.
 * Prioritizes:
 * 1. Repeated mistakes (times_failed >= 2)
 * 2. Overdue questions (oldest next_review_at first)
 */
export async function fetchDueRevisionQuestions(
  userId: string,
  limit = 10
): Promise<RevisionDueItem[]> {
  const nowISO = new Date().toISOString();

  const { data, error } = await supabase
    .from('user_question_revision')
    .select(`
      id,
      question_id,
      revision_level,
      next_review_at,
      times_failed,
      times_reviewed,
      mastered,
      question:questions (
        id,
        question_text,
        explanation,
        correct_option,
        difficulty,
        subject:subjects(id, name),
        topic:topics(id, name),
        exam:exams(id, name, slug),
        options:question_options(id, option_key, option_text)
      )
    `)
    .eq('user_id', userId)
    .eq('mastered', false)
    .lte('next_review_at', nowISO)
    .order('times_failed', { ascending: false })
    .order('next_review_at', { ascending: true })
    .limit(limit);

  if (error || !data) {
    console.error('Error fetching due revision questions:', error);
    return [];
  }

  return data
    .filter((item: any) => item.question)
    .map((item: any) => ({
      revision_id: item.id,
      question_id: item.question_id,
      revision_level: item.revision_level,
      next_review_at: item.next_review_at,
      times_failed: item.times_failed,
      times_reviewed: item.times_reviewed,
      mastered: item.mastered,
      question: {
        id: item.question.id,
        question_text: item.question.question_text,
        explanation: item.question.explanation,
        correct_option: item.question.correct_option,
        difficulty: item.question.difficulty,
        subject: item.question.subject,
        topic: item.question.topic,
        exam: item.question.exam,
        options: (item.question.options || []).sort((a: any, b: any) =>
          a.option_key.localeCompare(b.option_key)
        ),
      },
    }));
}

/**
 * Authoritatively submits a student's answer to a revision question via PostgreSQL RPC.
 * Automatically handles:
 * - Grading against server answer key
 * - Logging standard question_attempt row
 * - Refreshing user performance summary and topic mastery
 * - Advancing or resetting spaced revision interval
 */
export async function submitRevisionAnswer(
  questionId: string,
  selectedOption: string,
  timeSpentSeconds = 15
): Promise<{
  is_correct: boolean;
  correct_option: string;
  explanation: string;
  revision_level: number;
  next_review_at: string;
  mastered: boolean;
}> {
  const { data, error } = await supabase.rpc('record_question_revision_attempt', {
    p_question_id: questionId,
    p_selected_option: selectedOption,
    p_time_spent_seconds: timeSpentSeconds,
  });

  if (error) {
    throw new Error(error.message || 'Failed to record revision attempt');
  }

  return data;
}
