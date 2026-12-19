/** Visual tokens for each exam hub. Class strings are literal so Tailwind keeps them. */
export interface ExamTheme {
  key: 'ssc' | 'upsc' | 'neet';
  /** Wrapper class that sets CSS variables in globals.css. */
  root: string;
  /** Active chip in the sticky section nav. */
  navActive: string;
  navIdle: string;
  /** Coming-soon strip */
  stripBg: string;
  stripRing: string;
  stripBadge: string;
  stripIcon: string;
  stripLink: string;
}

export const EXAM_THEMES: Record<ExamTheme['key'], ExamTheme> = {
  ssc: {
    key: 'ssc',
    root: 'exam-theme-ssc',
    navActive: 'bg-indigo-950 text-white shadow-sm',
    navIdle: 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-900',
    stripBg: 'bg-gradient-to-br from-orange-50 via-white to-emerald-50',
    stripRing: 'ring-orange-100',
    stripBadge: 'text-orange-700 ring-orange-200',
    stripIcon: 'bg-indigo-50 text-indigo-700',
    stripLink: 'text-indigo-700 hover:text-indigo-900',
  },
  upsc: {
    key: 'upsc',
    root: 'exam-theme-upsc',
    navActive: 'bg-maroon-800 text-amber-50 shadow-sm',
    navIdle: 'text-stone-600 hover:bg-amber-50 hover:text-maroon-800',
    stripBg: 'bg-gradient-to-br from-amber-50 via-[#fffdf8] to-maroon-50',
    stripRing: 'ring-amber-200/70',
    stripBadge: 'text-maroon-700 ring-maroon-200',
    stripIcon: 'bg-maroon-50 text-maroon-700',
    stripLink: 'text-maroon-700 hover:text-maroon-900',
  },
  neet: {
    key: 'neet',
    root: 'exam-theme-neet',
    navActive: 'bg-teal-600 text-white shadow-sm',
    navIdle: 'text-slate-600 hover:bg-teal-50 hover:text-teal-800',
    stripBg: 'bg-gradient-to-br from-teal-50 via-white to-cyan-50',
    stripRing: 'ring-teal-100',
    stripBadge: 'text-teal-700 ring-teal-200',
    stripIcon: 'bg-teal-50 text-teal-700',
    stripLink: 'text-teal-700 hover:text-teal-900',
  },
};
