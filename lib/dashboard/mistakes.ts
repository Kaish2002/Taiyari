import { lineName, stopTitle } from '../metro/labels.ts';

export interface Mistake {
  id: string;
  questionId: string;
  /** Physics, or Indian History: what the student calls a subject. */
  subject: string;
  /** The chapter in it. Empty when it says no more than the subject. */
  chapter: string;
  text: string;
  /** Null when the question was left out. */
  chosen: string | null;
}

export interface SubjectMistakes { subject: string; mistakes: Mistake[] }

/** Papers that hold many subjects, so their chapters are the subjects. */
const MANY_SUBJECTS = /^(general-studies|csat)/;

interface QuestionPlace {
  section?: { name: string; slug: string } | null;
  subject?: { name: string } | null;
  exam_topic?: { name: string } | null;
  /** The chapter that the topic is a part of, when it is one. */
  chapterName?: string;
}

/** Where a question belongs, in the names that the home page uses. */
export function placeOf({ section, subject, exam_topic: topic, chapterName }: QuestionPlace): Pick<Mistake, 'subject' | 'chapter'> {
  const chapter = chapterName ?? topic?.name ?? '';
  if (section && MANY_SUBJECTS.test(section.slug) && chapter) {
    return { subject: /^misc/i.test(chapter) ? 'Other topics' : stopTitle(chapter), chapter: chapterName && topic ? topic.name : '' };
  }
  return { subject: section ? lineName(section) : subject?.name ?? 'General', chapter };
}

/** Mistakes by subject, the one with the most first. Within a subject the newest stays first. */
export function bySubject(mistakes: readonly Mistake[]): SubjectMistakes[] {
  const groups = new Map<string, Mistake[]>();
  for (const mistake of mistakes) groups.set(mistake.subject, [...(groups.get(mistake.subject) ?? []), mistake]);
  return Array.from(groups, ([subject, own]) => ({ subject, mistakes: own })).sort((a, b) => b.mistakes.length - a.mistakes.length);
}
