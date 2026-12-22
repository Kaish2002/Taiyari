import type { ExtractedQuestionData } from './types';

// Until December 2026 the PDF import wrote this text, and answer A, when it found no answer.
const INVENTED_KEY = /^Official SSC CGL answer key: Option \([A-E]\)\. Refer to standard reference material/;

export const isInventedAnswer = (q: Pick<ExtractedQuestionData, 'explanation'>) => INVENTED_KEY.test(q.explanation || '');

/** Blanks an answer and explanation that the old PDF import made up, so an admin has to fill them in. */
export function withoutInventedAnswer<T extends Pick<ExtractedQuestionData, 'explanation' | 'correct_option'>>(q: T): T {
  return isInventedAnswer(q) ? { ...q, correct_option: '', explanation: '', requires_review: true } : q;
}

/** Numbers of the questions without a usable answer. These must never go live. */
export function questionsWithoutAnswer(questions: Array<Pick<ExtractedQuestionData, 'explanation' | 'correct_option' | 'question_number'>>): number[] {
  return questions.flatMap((q, i) =>
    !['A', 'B', 'C', 'D'].includes(q.correct_option) || isInventedAnswer(q) ? [q.question_number || i + 1] : []
  );
}
