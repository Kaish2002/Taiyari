import { LAUNCHED_HUBS, type LaunchedHub } from '@/lib/exams/launchedExams';
import type { UserProfile } from '@/lib/types';

/** The three questions a new student answers. Every answer is a column on `profiles`. */

interface Choice<T extends string> {
  value: T;
  label: string;
  hint: string;
}

const EXAM_HINTS: Record<LaunchedHub['key'], string> = {
  ssc: 'CGL, CHSL, MTS',
  upsc: 'Prelims and Mains',
  neet: 'MBBS and BDS',
};

/** `value` is the exam's slug; the profile route turns it into the exam's id. */
export const EXAM_CHOICES: readonly Choice<string>[] = LAUNCHED_HUBS.map((hub) => ({
  value: hub.examSlugs[0],
  label: hub.name,
  hint: EXAM_HINTS[hub.key],
}));

export const STAGE_CHOICES: readonly Choice<UserProfile['preparation_level']>[] = [
  { value: 'beginner', label: 'Just starting', hint: 'New to the syllabus' },
  { value: 'intermediate', label: 'Halfway', hint: 'Some topics done' },
  { value: 'advanced', label: 'Revising', hint: 'Mocks and weak topics' },
];

export const LANGUAGE_CHOICES: readonly Choice<UserProfile['preferred_language']>[] = [
  { value: 'en', label: 'English', hint: 'Questions in English' },
  { value: 'hi', label: 'हिन्दी', hint: 'Questions in Hindi, where available' },
];

export interface OnboardingAnswers {
  target_exams: string[];
  preparation_level: UserProfile['preparation_level'];
  preferred_language: UserProfile['preferred_language'];
}
