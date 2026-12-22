import { launchedHubFor, type LaunchedHub } from '../exams/launchedExams.ts';
import { isWrittenPaper, paperText, resolveMarkingScheme, type PaperInfo } from './marking.ts';

/**
 * How previous year papers look and what they say about themselves, per exam.
 * Kept free of React so the rules can be unit-tested.
 */

export type ExamThemeKey = LaunchedHub['key'] | 'other';

export interface ExamTheme {
  key: ExamThemeKey;
  /** Gradient behind a paper's cover; text on it is white. */
  cover: string;
  /** Small label and year colour on the cover. */
  accent: string;
  /** Main button. */
  primary: string;
  /** Selected filter tab. */
  tab: string;
  /** Card outline on hover. */
  ring: string;
}

export const EXAM_THEMES: Record<ExamThemeKey, ExamTheme> = {
  ssc: {
    key: 'ssc',
    cover: 'bg-gradient-to-br from-indigo-600 via-indigo-800 to-indigo-950',
    accent: 'text-amber-300',
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
    tab: 'bg-indigo-700 text-white',
    ring: 'hover:ring-indigo-300',
  },
  upsc: {
    key: 'upsc',
    cover: 'bg-gradient-to-br from-maroon-700 via-maroon-900 to-maroon-950',
    accent: 'text-amber-300',
    primary: 'bg-maroon-800 text-white hover:bg-maroon-900',
    tab: 'bg-maroon-800 text-white',
    ring: 'hover:ring-maroon-300',
  },
  neet: {
    key: 'neet',
    cover: 'bg-gradient-to-br from-teal-700 via-teal-800 to-cyan-950',
    accent: 'text-teal-200',
    primary: 'bg-teal-700 text-white hover:bg-teal-800',
    tab: 'bg-teal-700 text-white',
    ring: 'hover:ring-teal-300',
  },
  other: {
    key: 'other',
    cover: 'bg-gradient-to-br from-slate-600 via-slate-800 to-slate-950',
    accent: 'text-slate-200',
    primary: 'bg-slate-900 text-white hover:bg-slate-800',
    tab: 'bg-slate-900 text-white',
    ring: 'hover:ring-slate-300',
  },
};

export function examTheme(examSlug: string | null | undefined, categorySlug?: string | null): ExamTheme {
  const hub = launchedHubFor({ slug: examSlug, category: { slug: categorySlug } });
  return EXAM_THEMES[hub?.key ?? 'other'];
}

/** "+4 / −1", or null when the exam has no scheme on file. */
export function markingLabel(paper: PaperInfo): string | null {
  const scheme = resolveMarkingScheme(paper);
  return scheme ? `+${scheme.marks} / −${scheme.negative}` : null;
}

/** What the paper is made of. Empty when the exam or paper is not certain. */
export function paperSubjects(paper: PaperInfo): string[] {
  const slug = (paper.examSlug ?? '').toLowerCase().trim();
  const text = paperText(paper);
  switch (examTheme(slug).key) {
    case 'neet':
      return ['Physics', 'Chemistry', 'Biology'];
    case 'upsc':
      if (isWrittenPaper(paper)) return [];
      return /\bcsat\b|\bpaper\s*(2|ii)\b/.test(text)
        ? ['Comprehension', 'Reasoning', 'Numeracy']
        : ['History', 'Polity', 'Geography', 'Economy', 'Environment'];
    case 'ssc': {
      // Only the exams whose first paper has these four parts
      const name = `${slug.replace(/-/g, ' ')} ${text}`;
      const exam = name.match(/\b(cgl|chsl|mts|gd|cpo)\b/)?.[1];
      if (!exam || /\b(tier|paper)\s*(2|ii|3|iii)\b/.test(text)) return [];
      return ['Reasoning', 'General Awareness', 'Maths', exam === 'gd' ? 'English / Hindi' : 'English'];
    }
    default:
      return [];
  }
}
