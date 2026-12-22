/** Lists of questions that need an admin. The dashboard counts them and the question bank opens them, by the same rule. */
export const QUESTION_CHECKS = [
  { id: 'answer', label: 'Answer to check', task: 'Check answers the old PDF import made up', urgent: true },
  { id: 'in_review', label: 'In review', task: 'Review questions waiting for approval', urgent: false },
  { id: 'changes_requested', label: 'Changes asked', task: 'Correct questions a reviewer sent back', urgent: false },
  { id: 'approved', label: 'Approved, not live', task: 'Publish approved questions', urgent: false },
  { id: 'topic', label: 'No topic', task: 'Set the exam, subject or topic of questions', urgent: false },
  { id: 'difficulty', label: 'No difficulty', task: 'Set the difficulty of questions', urgent: false },
  { id: 'solution', label: 'No solution', task: 'Write missing solutions', urgent: false },
  { id: 'draft', label: 'Drafts', task: 'Finish and publish draft questions', urgent: false },
] as const;

export type QuestionCheck = (typeof QUESTION_CHECKS)[number]['id'];

export const isQuestionCheck = (value: string | null | undefined): value is QuestionCheck =>
  QUESTION_CHECKS.some((c) => c.id === value);

/** The start of the text the old PDF import wrote, with answer A, when it found no answer. */
const INVENTED_ANSWER = 'Official SSC CGL answer key: Option (%';

/** Narrows a Supabase query on `questions` to one list. Archived questions are the caller's to leave out. */
export function applyQuestionCheck<Q extends { eq: any; is: any; or: any; like: any }>(query: Q, check: QuestionCheck): Q {
  switch (check) {
    case 'answer':
      return query.like('explanation', INVENTED_ANSWER);
    case 'topic':
      return query.or('exam_id.is.null,section_id.is.null,exam_topic_id.is.null');
    case 'difficulty':
      return query.is('difficulty', null);
    case 'solution':
      return query.or('explanation.is.null,explanation.eq.""');
    default:
      return query.eq('status', check);
  }
}
