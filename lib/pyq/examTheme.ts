import { launchedHubFor, type LaunchedHub } from '../exams/launchedExams.ts';
import { resolveMarkingScheme, type PaperInfo } from './marking.ts';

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
  /** Selected filter tab. */
  tab: string;
  /** The table of papers: live test button, paper button, date heading, note under a year, picked years. */
  button: string;
  soft: string;
  band: string;
  note: string;
  chipOn: string;
  /** Card outline on hover. */
  ring: string;
}

export const EXAM_THEMES: Record<ExamThemeKey, ExamTheme> = {
  ssc: {
    key: 'ssc',
    cover: 'bg-gradient-to-br from-indigo-600 via-indigo-800 to-indigo-950',
    accent: 'text-amber-300',
    tab: 'bg-indigo-700 text-white',
    button: 'bg-indigo-700 text-white hover:bg-indigo-800',
    soft: 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100',
    band: 'bg-indigo-50 text-indigo-800',
    note: 'text-indigo-700',
    chipOn: 'border-indigo-700 bg-indigo-50 text-indigo-700',
    ring: 'hover:ring-indigo-300',
  },
  upsc: {
    key: 'upsc',
    cover: 'bg-gradient-to-br from-maroon-700 via-maroon-900 to-maroon-950',
    accent: 'text-amber-300',
    // Orange here, not the hub's maroon
    tab: 'bg-orange-700 text-white',
    button: 'bg-orange-700 text-white hover:bg-orange-800',
    soft: 'border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100',
    band: 'bg-orange-50 text-orange-800',
    note: 'text-orange-700',
    chipOn: 'border-orange-700 bg-orange-50 text-orange-700',
    ring: 'hover:ring-maroon-300',
  },
  neet: {
    key: 'neet',
    cover: 'bg-gradient-to-br from-teal-700 via-teal-800 to-cyan-950',
    accent: 'text-teal-200',
    tab: 'bg-teal-700 text-white',
    button: 'bg-teal-700 text-white hover:bg-teal-800',
    soft: 'border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100',
    band: 'bg-teal-50 text-teal-800',
    note: 'text-teal-700',
    chipOn: 'border-teal-700 bg-teal-50 text-teal-700',
    ring: 'hover:ring-teal-300',
  },
  other: {
    key: 'other',
    cover: 'bg-gradient-to-br from-slate-600 via-slate-800 to-slate-950',
    accent: 'text-slate-200',
    tab: 'bg-slate-900 text-white',
    button: 'bg-slate-700 text-white hover:bg-slate-800',
    soft: 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100',
    band: 'bg-slate-50 text-slate-800',
    note: 'text-slate-700',
    chipOn: 'border-slate-700 bg-slate-50 text-slate-700',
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
