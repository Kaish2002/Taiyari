/** Visual tokens for each exam hub. Class strings are literal so Tailwind keeps them. */
export interface ExamTheme {
  key: 'ssc' | 'upsc' | 'neet';
  /** Wrapper class that sets CSS variables in globals.css. */
  root: string;
  /** Active chip in the sticky section nav. */
  navActive: string;
  navIdle: string;
  /** Practice banners */
  bannerBg: string;
  bannerGlow: string;
  bannerAccent: string;
  bannerBtn: string;
  bannerChipOn: string;
  bannerTile: string;
}

export const EXAM_THEMES: Record<ExamTheme['key'], ExamTheme> = {
  ssc: {
    key: 'ssc',
    root: 'exam-theme-ssc',
    navActive: 'bg-indigo-950 text-white shadow-sm',
    navIdle: 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-900',
    bannerBg: 'bg-gradient-to-br from-indigo-950 via-[#1b1a4a] to-slate-950',
    bannerGlow: 'bg-orange-500/25',
    bannerAccent: 'text-orange-300',
    bannerBtn: 'bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 hover:brightness-105',
    bannerChipOn: 'bg-white text-indigo-950',
    bannerTile: 'bg-white/[0.07] ring-white/10 hover:bg-white/[0.12] hover:ring-orange-300/40',
  },
  upsc: {
    key: 'upsc',
    root: 'exam-theme-upsc',
    navActive: 'bg-maroon-800 text-amber-50 shadow-sm',
    navIdle: 'text-stone-600 hover:bg-amber-50 hover:text-maroon-800',
    bannerBg: 'bg-gradient-to-br from-maroon-900 via-maroon-950 to-stone-950',
    bannerGlow: 'bg-amber-500/20',
    bannerAccent: 'text-amber-300',
    bannerBtn: 'bg-amber-400 text-maroon-950 hover:bg-amber-300',
    bannerChipOn: 'bg-amber-100 text-maroon-950',
    bannerTile: 'bg-white/[0.06] ring-amber-200/15 hover:bg-white/[0.1] hover:ring-amber-300/40',
  },
  neet: {
    key: 'neet',
    root: 'exam-theme-neet',
    navActive: 'bg-teal-600 text-white shadow-sm',
    navIdle: 'text-slate-600 hover:bg-teal-50 hover:text-teal-800',
    bannerBg: 'bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900',
    bannerGlow: 'bg-cyan-400/25',
    bannerAccent: 'text-teal-200',
    bannerBtn: 'bg-white text-teal-900 hover:bg-teal-50',
    bannerChipOn: 'bg-white text-teal-900',
    bannerTile: 'bg-white/[0.08] ring-white/15 hover:bg-white/[0.14] hover:ring-teal-200/50',
  },
};
