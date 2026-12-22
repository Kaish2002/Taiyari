/** Live-attempt helpers for PYQ papers (pure, unit-tested). */
import { questionMarks, type MarkingScheme } from './marking.ts';

export interface AttemptOption {
  key: string;
  text: string;
  textHi: string | null;
  /** Storage path or URL until signed on the server, then a URL. */
  image: string | null;
}

export interface AttemptQuestion {
  id: string;
  number: number;
  text: string;
  textHi: string | null;
  section: string;
  sectionId: string | null;
  topic: string | null;
  topicId: string | null;
  difficulty: string | null;
  image: string | null;
  options: AttemptOption[];
  correct: string | null;
  marks: number;
  negative: number;
  explanation: string | null;
  explanationHi: string | null;
  explanationImage: string | null;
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

type RawOption = { option_key?: string | null; option_text?: string | null; option_text_hi?: string | null; option_image?: string | null };
type Named = { id: string; name: string | null };
type RawQuestion = {
  id: string;
  question_number?: number | null;
  question_text?: string | null;
  question_text_hi?: string | null;
  explanation_hi?: string | null;
  difficulty?: string | null;
  section?: Named | Named[] | null;
  exam_topic?: Named | Named[] | null;
  question_image?: string | null;
  explanation_image_path?: string | null;
  correct_option?: string | null;
  marks?: number | string | null;
  negative_marks?: number | string | null;
  explanation?: string | null;
  status?: string | null;
  question_options?: RawOption[] | null;
};

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : null;
};

const one = (v: Named | Named[] | null | undefined): Named | null => (Array.isArray(v) ? v[0] : v) ?? null;

const img = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null);

/**
 * Map DB rows to attempt questions: drops archived ones, sorts by number,
 * normalises keys, and fills marks from the exam's scheme where unset.
 */
export function toAttemptQuestions(
  rows: RawQuestion[] | null | undefined,
  scheme: MarkingScheme | null = null
): AttemptQuestion[] {
  return (rows ?? [])
    .filter((q) => q.status !== 'archived')
    .map((q, i) => ({
      id: q.id,
      number: q.question_number || i + 1,
      text: q.question_text ?? '',
      textHi: q.question_text_hi ?? null,
      section: one(q.section)?.name || 'All questions',
      sectionId: one(q.section)?.id ?? null,
      topic: one(q.exam_topic)?.name ?? null,
      topicId: one(q.exam_topic)?.id ?? null,
      difficulty: q.difficulty ?? null,
      image: img(q.question_image),
      options: (q.question_options ?? [])
        .filter((o) => o.option_key)
        .map((o) => ({
          key: String(o.option_key).trim().toUpperCase(),
          text: o.option_text ?? '',
          textHi: o.option_text_hi ?? null,
          image: img(o.option_image),
        }))
        .sort((a, b) => a.key.localeCompare(b.key)),
      correct: q.correct_option ? q.correct_option.trim().toUpperCase() : null,
      ...questionMarks({ marks: num(q.marks), negative: num(q.negative_marks) }, scheme),
      explanation: q.explanation ?? null,
      explanationHi: q.explanation_hi ?? null,
      explanationImage: img(q.explanation_image_path),
    }))
    .sort((a, b) => a.number - b.number);
}

/** Every image path a set of questions refers to (question, options, explanation). */
export function attemptImagePaths(questions: AttemptQuestion[]): string[] {
  const out = new Set<string>();
  for (const q of questions) {
    if (q.image) out.add(q.image);
    if (q.explanationImage) out.add(q.explanationImage);
    for (const o of q.options) if (o.image) out.add(o.image);
  }
  return [...out];
}

/** Replace image paths using a path → URL map; paths with no URL are dropped. */
export function applyImageUrls(questions: AttemptQuestion[], urls: Map<string, string>): AttemptQuestion[] {
  const map = (p: string | null) => (p ? urls.get(p) ?? null : null);
  return questions.map((q) => ({
    ...q,
    image: map(q.image),
    explanationImage: map(q.explanationImage),
    options: q.options.map((o) => ({ ...o, image: map(o.image) })),
  }));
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

/**
 * Paper duration in seconds: the paper's own, else the exam scheme's, else
 * one minute per question (min 10 min).
 */
export function attemptDurationSeconds(
  durationMinutes: number | null | undefined,
  questionCount: number,
  schemeMinutes?: number | null
): number {
  const minutes =
    durationMinutes && durationMinutes > 0
      ? durationMinutes
      : schemeMinutes && schemeMinutes > 0
        ? schemeMinutes
        : Math.max(10, questionCount);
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
