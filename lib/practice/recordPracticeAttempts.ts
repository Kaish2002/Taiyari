import { supabase } from '@/lib/supabase/client';
import { guestCall } from '@/lib/guest/guestClient';

export type PracticeSource = 'practice' | 'pyq' | 'quiz' | 'drill';

export interface PracticeAttemptInput {
  questionId: string;
  selectedOption: string;
  timeSpentSeconds?: number;
  source: PracticeSource;
}

export interface PracticeAttemptResult {
  saved: number;
  correct: number;
}

/**
 * Saves answered questions through the record_practice_attempts RPC, which grades
 * them on the server and updates the streak and performance summary.
 * Returns null when nothing could be saved, so callers never count a streak or
 * progress for answers that were not stored.
 */
export async function recordPracticeAttempts(
  attempts: PracticeAttemptInput[],
  /** Save as the guest of this browser instead of the signed-in student. */
  asGuest = false
): Promise<PracticeAttemptResult | null> {
  if (attempts.length === 0) return { saved: 0, correct: 0 };
  try {
    const rows = attempts.map((a) => ({
      question_id: a.questionId,
      selected_option: a.selectedOption,
      time_spent_seconds: Math.max(1, Math.round(a.timeSpentSeconds || 1)),
      source: a.source,
    }));
    if (asGuest) {
      const saved = await guestCall('practice', { attempts: rows });
      return { saved: Number(saved?.saved || 0), correct: Number(saved?.correct || 0) };
    }
    const { data, error } = await supabase.rpc('record_practice_attempts', { p_attempts: rows });
    if (error) {
      console.error('record_practice_attempts failed:', error.message);
      return null;
    }
    return { saved: Number(data?.saved || 0), correct: Number(data?.correct || 0) };
  } catch (e) {
    console.error('record_practice_attempts threw:', e);
    return null;
  }
}
