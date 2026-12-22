/** How practice picks the next question. Pure, so the rules can be tested on their own. */

export type Level = 'easy' | 'medium' | 'hard';
export const LEVELS: Level[] = ['easy', 'medium', 'hard'];

/** Prepared by the database function practice_plan(). */
export interface PracticePlan {
  start_level: Level;
  /** Different questions in the chosen exam, subject or topic. */
  total: number;
  /** Earlier mistakes that are due again. */
  due: Array<{ id: string; level: Level }>;
  easy: string[];
  medium: string[];
  hard: string[];
}

export interface LevelState {
  level: Level;
  /** Right and wrong answers in a row since the last change of level. */
  right: number;
  wrong: number;
}

export interface NextQuestion {
  id: string;
  level: Level;
  /** An earlier mistake that is asked again. */
  isReview: boolean;
}

const IN_A_ROW = 2;
/** A right answer slower than this does not count towards the next level. */
export const SLOW_SECONDS: Record<Level, number> = { easy: 90, medium: 120, hard: 180 };
/** Every third question is an earlier mistake, as long as there are any due. */
const REVIEW_EVERY = 3;

const move = (level: Level, step: 1 | -1): Level =>
  LEVELS[Math.min(LEVELS.length - 1, Math.max(0, LEVELS.indexOf(level) + step))];

export const startState = (level: Level): LevelState => ({ level, right: 0, wrong: 0 });

/** Two right in a row: one level up. Two wrong in a row: one level down. */
export function afterAnswer(state: LevelState, answer: { isCorrect: boolean; seconds: number; question: NextQuestion }): LevelState {
  // Earlier mistakes can be of any level, so they say little about the current one
  if (answer.question.isReview) return state;
  if (answer.isCorrect) {
    if (answer.seconds > SLOW_SECONDS[answer.question.level]) return { ...state, wrong: 0 };
    return state.right + 1 >= IN_A_ROW ? startState(move(state.level, 1)) : { ...state, right: state.right + 1, wrong: 0 };
  }
  return state.wrong + 1 >= IN_A_ROW ? startState(move(state.level, -1)) : { ...state, right: 0, wrong: state.wrong + 1 };
}

/** Levels to look in: the student's own first, then the nearest one, easier before harder. */
const searchOrder: Record<Level, Level[]> = {
  easy: ['easy', 'medium', 'hard'],
  medium: ['medium', 'easy', 'hard'],
  hard: ['hard', 'medium', 'easy'],
};

/**
 * The next question, or null when every prepared question has been used.
 * `only` keeps to one level, for students who choose the difficulty themselves.
 */
export function pickNext(plan: PracticePlan, state: LevelState, used: Set<string>, only?: Level | null): NextQuestion | null {
  const due = plan.due.find((d) => !used.has(d.id) && (!only || d.level === only));
  const review = due ? { id: due.id, level: due.level, isReview: true } : null;
  if (review && (used.size + 1) % REVIEW_EVERY === 0) return review;

  const dueIds = new Set(plan.due.map((d) => d.id));
  for (const level of only ? [only] : searchOrder[state.level]) {
    const id = plan[level].find((x) => !used.has(x) && !dueIds.has(x));
    if (id) return { id, level, isReview: false };
  }
  return review;
}

/** Questions that may come next, whatever the answer: loaded ahead so the student never waits. */
export function likelyNext(plan: PracticePlan, state: LevelState, used: Set<string>, only?: Level | null, perLevel = 3): string[] {
  const ids: string[] = [];
  const levels: Level[] = only ? [only] : [state.level, move(state.level, 1), move(state.level, -1)];
  for (const level of new Set(levels)) {
    const seen = new Set(used);
    for (let i = 0; i < perLevel; i++) {
      const next = pickNext({ ...plan, due: [] }, startState(level), seen, only);
      if (!next) break;
      seen.add(next.id);
      ids.push(next.id);
    }
  }
  ids.push(...plan.due.filter((d) => !used.has(d.id)).slice(0, 2).map((d) => d.id));
  return Array.from(new Set(ids));
}

/** Seconds for one question in a timed drill, from the real papers (NEET: 180 questions in 180 minutes). */
export function drillSecondsPerQuestion(examSlug: string | null | undefined): number {
  const slug = (examSlug || '').toLowerCase();
  if (slug.startsWith('upsc')) return 72;
  if (slug.startsWith('ssc')) return 36;
  return 60;
}
