/** Answers and question states of a test in progress. Pure, shared by mock tests and PYQ papers. */

export interface ExamOption {
  /** What is saved and graded. */
  key: string;
  /** What the student sees: A, B, C... */
  label: string;
  text: string;
  textHi?: string | null;
  image?: string | null;
}

export interface ExamQuestion {
  id: string;
  section: string;
  text: string;
  textHi?: string | null;
  image?: string | null;
  options: ExamOption[];
  marks: number;
  negative: number;
}

export type ExamStatus = 'not_visited' | 'not_answered' | 'answered' | 'marked_for_review' | 'answered_and_marked';

/** Field names are those submit_test_attempt() reads. */
export interface ExamAnswer {
  questionId: string;
  selectedOption: string | null;
  markedForReview: boolean;
  timeSpentSeconds: number;
  isVisited: boolean;
}

export type ExamAnswers = Record<string, ExamAnswer>;

export const emptyAnswer = (questionId: string): ExamAnswer => ({
  questionId,
  selectedOption: null,
  markedForReview: false,
  timeSpentSeconds: 0,
  isVisited: false,
});

export function statusOf(answer: ExamAnswer | undefined): ExamStatus {
  if (!answer?.isVisited) return 'not_visited';
  if (answer.selectedOption) return answer.markedForReview ? 'answered_and_marked' : 'answered';
  return answer.markedForReview ? 'marked_for_review' : 'not_answered';
}

export function countStatuses(questions: ExamQuestion[], answers: ExamAnswers): Record<ExamStatus, number> {
  const counts: Record<ExamStatus, number> = { not_visited: 0, not_answered: 0, answered: 0, marked_for_review: 0, answered_and_marked: 0 };
  for (const q of questions) counts[statusOf(answers[q.id])] += 1;
  return counts;
}

export interface SavedExam {
  answers: ExamAnswers;
  /** Milliseconds, by the clock of the place it was saved. */
  savedAt: number;
}

/**
 * Answers to go on with: the newer of the copy on this device and the one on the server.
 * Only questions of this test are kept, whatever a copy holds.
 */
export function restoreAnswers(questions: ExamQuestion[], copies: Array<SavedExam | null | undefined>): ExamAnswers {
  const newest = copies
    .filter((c): c is SavedExam => Boolean(c?.answers && typeof c.answers === 'object'))
    .sort((a, b) => b.savedAt - a.savedAt)[0];
  const answers: ExamAnswers = {};
  for (const q of questions) {
    const saved = newest?.answers[q.id];
    if (!saved) continue;
    const selected = q.options.some((o) => o.key === saved.selectedOption) ? saved.selectedOption : null;
    const seconds = Number(saved.timeSpentSeconds);
    answers[q.id] = {
      questionId: q.id,
      selectedOption: selected,
      markedForReview: saved.markedForReview === true,
      timeSpentSeconds: Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : 0,
      isVisited: saved.isVisited !== false,
    };
  }
  return answers;
}

/** Adds the time since the question was opened. */
export function addTime(answers: ExamAnswers, questionId: string, seconds: number): ExamAnswers {
  const current = answers[questionId] || emptyAnswer(questionId);
  return { ...answers, [questionId]: { ...current, isVisited: true, timeSpentSeconds: current.timeSpentSeconds + Math.max(0, Math.round(seconds)) } };
}

/** The next question without an answer after the given one, going round once; -1 when all are answered. */
export function nextUnanswered(questions: ExamQuestion[], answers: ExamAnswers, from: number): number {
  for (let step = 1; step <= questions.length; step++) {
    const index = (from + step) % questions.length;
    if (!answers[questions[index].id]?.selectedOption) return index;
  }
  return -1;
}
