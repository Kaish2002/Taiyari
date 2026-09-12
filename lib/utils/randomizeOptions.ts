import type { Question, QuestionOption } from '../types';

export type OptionLabel = 'A' | 'B' | 'C' | 'D' | 'E';

export interface DisplayOption extends QuestionOption {
  display_label: OptionLabel;
  canonical_key: OptionLabel;
}

export type RandomizedQuestion<T = Question> = T & {
  options: DisplayOption[];
};

/**
 * 32-bit FNV-1a string hashing function.
 * Produces a stable unsigned 32-bit integer for any input string.
 */
export function hashString(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Mulberry32 PRNG (Pseudo-Random Number Generator).
 * Fast, high-entropy 32-bit generator ideal for deterministic shuffling.
 */
export function createPRNG(seed: number): () => number {
  let state = seed >>> 0;
  return function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DISPLAY_LABELS: OptionLabel[] = ['A', 'B', 'C', 'D', 'E'];

/**
 * Deterministically shuffles an array of options for a single question using a seed string.
 * - Guarantees a genuine permutation (no duplicate options, no omitted options).
 * - Assigns `display_label` based on shuffled array index (0 -> 'A', 1 -> 'B', 2 -> 'C', 3 -> 'D').
 * - Retains original `option_key` and adds `canonical_key` for explicit server grading.
 * - Preserves all bilingual properties (`option_text`, `option_text_hi`, `option_image`, etc.).
 */
export function shuffleOptions<T extends { option_key?: string; option_text?: string; option_text_hi?: string | null }>(
  options: T[] | undefined | null,
  seedKey: string
): (T & { display_label: OptionLabel; canonical_key: OptionLabel })[] {
  if (!options || options.length === 0) {
    return [];
  }

  // Clone array to avoid mutating source
  const shuffled = [...options];

  if (shuffled.length > 1) {
    const seed = hashString(seedKey);
    const rng = createPRNG(seed);

    // Fisher-Yates shuffle algorithm
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const temp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = temp;
    }
  }

  return shuffled.map((opt, idx) => {
    const canonicalKey = (opt.option_key || DISPLAY_LABELS[idx] || 'A') as OptionLabel;
    const displayLabel = (DISPLAY_LABELS[idx] || 'E') as OptionLabel;
    return {
      ...opt,
      canonical_key: canonicalKey,
      display_label: displayLabel,
    };
  });
}

/**
 * Randomizes options for a single question given an attempt seed.
 * Combines `attemptSeed` + `question.id` (or question order) to generate a unique question seed.
 */
export function randomizeQuestionOptions<T extends { id?: string; options?: any[] }>(
  question: T,
  attemptSeed: string
): Omit<T, 'options'> & { options: DisplayOption[] } {
  const qId = question.id || 'q_unknown';
  const seedKey = `${attemptSeed}_${qId}`;
  const shuffled = shuffleOptions(question.options, seedKey);
  return {
    ...question,
    options: shuffled as DisplayOption[],
  };
}

/**
 * Randomizes options for an entire array of questions given an attempt seed.
 * If no attemptSeed is provided, generates a fresh random seed for this session.
 */
export function randomizeQuestionsOptions<T extends { id?: string; options?: any[] }>(
  questions: T[],
  attemptSeed?: string
): (Omit<T, 'options'> & { options: DisplayOption[] })[] {
  const seed = attemptSeed || `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  return questions.map((q) => randomizeQuestionOptions(q, seed));
}
