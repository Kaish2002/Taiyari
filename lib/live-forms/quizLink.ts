/**
 * Where the practice quiz card of a live form leads. The public page and the admin editor
 * both use this, so the editor shows the same exam that students will get.
 */

import type { LiveFormQuizConfig } from '../types.ts';

const CATEGORY_EXAMS: Record<string, string> = {
  SSC: 'ssc',
  UPSC: 'upsc',
  CUET: 'cuet',
  NEET: 'neet',
  Banking: 'banking',
  Railways: 'railways',
};

/** Exam that a category stands for. Empty when the category covers many exams. */
export function categoryExamSlug(category?: string | null): string {
  return (category && CATEGORY_EXAMS[category]) || '';
}

type QuizLink = Pick<LiveFormQuizConfig, 'exam_slug' | 'target_url'>;

/**
 * A link that only opens the practice page, with or without an exam, is a choice of exam and not
 * a page of its own. Older forms and JSON files store one, and it would hide the exam that the
 * admin picks from the list.
 */
export function normalizeQuiz<T extends QuizLink>(quiz: T): T {
  const link = (quiz.target_url ?? '').trim().match(/^\/pyqs\/practice(?:\?exam=([\w-]+))?$/);
  return link ? { ...quiz, target_url: '', exam_slug: link[1] || quiz.exam_slug } : quiz;
}

export function quizHref(quiz: QuizLink | null | undefined, category?: string | null): string {
  const { target_url, exam_slug } = normalizeQuiz<QuizLink>(quiz ?? {});
  if (target_url) return target_url;
  const slug = exam_slug || categoryExamSlug(category);
  return slug ? `/pyqs/practice?exam=${encodeURIComponent(slug)}` : '/pyqs/practice';
}

export interface PracticeExam {
  slug: string;
  name: string;
  /** Published questions that practice can use. Null when they could not be counted. */
  questions: number | null;
}

export interface ExamChoices {
  options: { value: string; label: string }[];
  /** What the admin should know about the chosen exam, or null when all is well. */
  problem: string | null;
}

/** Options of the exam dropdown, with a warning when the choice leads students nowhere useful. */
export function examChoices(exams: PracticeExam[], quiz: QuizLink, category?: string | null): ExamChoices {
  const fromCategory = exams.find((e) => e.slug === categoryExamSlug(category));
  const label = (e: PracticeExam) => (e.questions === 0 ? `${e.name} (no questions yet)` : e.name);

  const options = [
    { value: '', label: fromCategory ? `Same as category: ${fromCategory.name}` : 'Student chooses the exam' },
    ...exams.map((e) => ({ value: e.slug, label: label(e) })),
  ];

  const saved = quiz.exam_slug || '';
  const isMissing = saved !== '' && !exams.some((e) => e.slug === saved);
  if (isMissing) options.push({ value: saved, label: `${saved} (not on the website)` });

  if (isMissing) return { options, problem: `The website has no practice exam called "${saved}". Choose one from the list.` };
  const chosen = saved ? exams.find((e) => e.slug === saved) : fromCategory;
  if (chosen?.questions === 0) return { options, problem: `${chosen.name} has no published practice questions yet, so students would find nothing there.` };
  return { options, problem: null };
}
