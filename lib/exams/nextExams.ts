import type { LaunchedHub } from './launchedExams.ts';

/** A place on the way after the last chapter: a stage of the exam, or the exam itself. */
export interface ExamStop {
  /** exam_stages.code. Left out when the exam has one stage, or when the stage has no chapters. */
  code?: string;
  name: string;
  /** YYYY-MM-DD, only from an official notice. The map then counts the days. */
  date?: string;
  /** Shown while there is no official date. */
  note?: string;
}

/** The next exam of each hub. Write a date here once it is official, and the new year when an exam is over. */
export const NEXT_EXAMS: Record<LaunchedHub['key'], { name: string; stops: ExamStop[] }> = {
  neet: { name: 'NEET UG 2027', stops: [{ name: 'Exam day', note: 'Expected early May' }] },
  ssc: {
    name: 'SSC CGL 2027',
    stops: [{ code: 'TIER_1', name: 'Tier 1', note: 'Date not out yet' }, { code: 'TIER_2', name: 'Tier 2', note: 'After Tier 1' }],
  },
  // UPSC annual calendar 2027
  upsc: {
    name: 'UPSC CSE 2027',
    stops: [{ code: 'PRELIMS', name: 'Prelims', date: '2027-05-23' }, { code: 'MAINS', name: 'Mains', date: '2027-08-20' }, { name: 'Interview', note: 'After Mains' }],
  },
};
