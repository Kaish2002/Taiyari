import { supabase } from '@/lib/supabase/client';
import { getSharedResult, guestCall } from '@/lib/guest/guestClient';

/** Test attempts, for members (their own session) and guests (through the server). */

async function rpc(name: string, args: Record<string, unknown>) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}

export const startAttempt = (testId: string, asGuest: boolean) =>
  asGuest ? guestCall('start', { test_id: testId }) : rpc('start_test_attempt', { p_test_id: testId });

export const getAttemptQuestions = (attemptId: string, asGuest: boolean) =>
  asGuest ? guestCall('questions', { attempt_id: attemptId }) : rpc('get_attempt_questions', { p_attempt_id: attemptId });

/** Keeps a copy of the answers on the server while the test runs. */
export const saveProgress = (attemptId: string, answers: unknown, asGuest: boolean) =>
  asGuest
    ? guestCall('save', { attempt_id: attemptId, answers })
    : rpc('save_test_progress', { p_attempt_id: attemptId, p_answers: answers });

export const submitAttempt = (attemptId: string, answers: unknown, asGuest: boolean) =>
  asGuest
    ? guestCall('submit', { attempt_id: attemptId, answers })
    : rpc('submit_test_attempt', { p_attempt_id: attemptId, p_answers: answers });

export interface AttemptResult {
  insights: any;
  attempt: { score: number | null; status: string; time_taken_seconds: number; submitted_at: string | null; share_key?: string } | null;
}

export async function getAttemptResult(attemptId: string, as: { shareKey?: string | null; guest: boolean }): Promise<AttemptResult> {
  if (as.shareKey) return getSharedResult(as.shareKey);
  if (as.guest) return guestCall('result', { attempt_id: attemptId });
  const [insights, attempt] = await Promise.all([
    rpc('get_attempt_result_insights', { p_attempt_id: attemptId }),
    supabase.from('test_attempts').select('id, score, status, time_taken_seconds, submitted_at').eq('id', attemptId).single(),
  ]);
  return { insights, attempt: attempt.data };
}
