import type { CohortInput, ResultAnalysis, ResultQuestion } from '@/lib/mock-tests/resultAnalysis';

/** An option after per-attempt shuffling: display_label is what the student saw (A–D). */
export interface DisplayOption {
  id?: string;
  option_key: string;
  canonical_key?: string;
  display_label?: string;
  option_text: string | null;
  option_text_hi?: string | null;
  option_image?: string | null;
}

export type ReviewQuestion = Omit<ResultQuestion, 'options'> & { options: DisplayOption[] };

export type ReviewAnalysis = Omit<ResultAnalysis, 'questions'> & { questions: ReviewQuestion[] };

export interface ResultMeta {
  testId: string;
  title: string;
  examName: string | null;
  examSlug: string | null;
  durationMinutes: number | null;
  timeTakenSeconds: number;
  submittedAt: string | null;
  timedOut: boolean;
  previousScore: number | null;
  cohort: CohortInput | null;
}

/** The label the student saw for an option key, falling back to the key itself. */
export function labelFor(q: ReviewQuestion, key: string | null): string | null {
  if (!key) return null;
  const opt = q.options.find((o) => (o.canonical_key || o.option_key) === key);
  return opt?.display_label || key;
}
