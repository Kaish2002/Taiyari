/** Live-attempt helpers for PYQ papers (pure, unit-tested). */

export interface AttemptOption {
  key: string;
  text: string;
}

export interface AttemptQuestion {
  id: string;
  number: number;
  text: string;
  options: AttemptOption[];
  correct: string | null;
  marks: number;
  negative: number;
  explanation: string | null;
}

export interface AttemptScore {
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  skipped: number;
  /** Correct ÷ attempted, 0–100, rounded. */
  accuracy: number;
}

type RawOption = { option_key?: string | null; option_text?: string | null };
type RawQuestion = {
  id: string;
  question_number?: number | null;
  question_text?: string | null;
  correct_option?: string | null;
  marks?: number | string | null;
  negative_marks?: number | string | null;
  explanation?: string | null;
  status?: string | null;
  question_options?: RawOption[] | null;
};

const num = (v: unknown, fallback: number) => {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : fallback;
};

/** Map DB rows to attempt questions: drops archived ones, sorts by number, normalises keys. */
export function toAttemptQuestions(rows: RawQuestion[] | null | undefined): AttemptQuestion[] {
  return (rows ?? [])
    .filter((q) => q.status !== 'archived')
    .map((q, i) => ({
      id: q.id,
      number: q.question_number || i + 1,
      text: q.question_text ?? '',
      options: (q.question_options ?? [])
        .filter((o) => o.option_key)
        .map((o) => ({ key: String(o.option_key).trim().toUpperCase(), text: o.option_text ?? '' }))
        .sort((a, b) => a.key.localeCompare(b.key)),
      correct: q.correct_option ? q.correct_option.trim().toUpperCase() : null,
      marks: num(q.marks, 1),
      negative: Math.abs(num(q.negative_marks, 0)),
      explanation: q.explanation ?? null,
    }))
    .sort((a, b) => a.number - b.number);
}

export function scoreAttempt(questions: AttemptQuestion[], answers: Record<string, string | undefined>): AttemptScore {
  let score = 0;
  let maxScore = 0;
  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  for (const q of questions) {
    maxScore += q.marks;
    const a = answers[q.id];
    if (!a) {
      skipped += 1;
    } else if (q.correct && a === q.correct) {
      correct += 1;
      score += q.marks;
    } else {
      wrong += 1;
      score -= q.negative;
    }
  }
  const attempted = correct + wrong;
  return {
    score: Math.round(score * 100) / 100,
    maxScore,
    correct,
    wrong,
    skipped,
    accuracy: attempted === 0 ? 0 : Math.round((correct / attempted) * 100),
  };
}

/** Paper duration in seconds: the paper's own, else one minute per question (min 10 min). */
export function attemptDurationSeconds(durationMinutes: number | null | undefined, questionCount: number): number {
  const minutes = durationMinutes && durationMinutes > 0 ? durationMinutes : Math.max(10, questionCount);
  return Math.round(minutes * 60);
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}
