/** What a student can report. The values are fixed by the question_reports table. */
export const REPORT_REASONS = [
  { value: 'wrong_key', label: 'The answer is wrong' },
  { value: 'error', label: 'The question or an option is wrong' },
  { value: 'typo', label: 'Spelling or translation mistake' },
  { value: 'formatting', label: 'Picture or formula does not show' },
  { value: 'other', label: 'Something else' },
] as const;
