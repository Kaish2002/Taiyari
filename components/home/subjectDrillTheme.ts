export interface SubjectDrillTheme {
  numberBadge: string;
  countBadge: string;
  cardBorderHover: string;
  topicTags: string[];
  defaultTopicTag: string;
  button: string;
  getTopicTagClass: (index: number) => string;
}

const THEMES: Record<string, Omit<SubjectDrillTheme, 'getTopicTagClass'>> = {
  // Quantitative Aptitude / Mathematics (Indigo / Blue palette)
  quant: {
    numberBadge: 'bg-indigo-50 text-indigo-700 border border-indigo-200/90 shadow-2xs',
    countBadge: 'bg-indigo-50/80 text-indigo-700 border border-indigo-200/60',
    cardBorderHover: 'hover:border-indigo-400 hover:shadow-lg hover:shadow-indigo-500/15',
    topicTags: [
      'bg-indigo-50/90 text-indigo-900 border border-indigo-200/80 hover:bg-indigo-100/90 hover:border-indigo-300',
      'bg-blue-50/90 text-blue-900 border border-blue-200/80 hover:bg-blue-100/90 hover:border-blue-300',
      'bg-sky-50/90 text-sky-900 border border-sky-200/80 hover:bg-sky-100/90 hover:border-sky-300',
    ],
    defaultTopicTag: 'bg-indigo-50/90 text-indigo-900 border border-indigo-200/80 hover:bg-indigo-100/90',
    button: 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold shadow-md shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all',
  },

  // Reasoning & Intelligence (Purple / Violet palette)
  reasoning: {
    numberBadge: 'bg-purple-50 text-purple-700 border border-purple-200/90 shadow-2xs',
    countBadge: 'bg-purple-50/80 text-purple-700 border border-purple-200/60',
    cardBorderHover: 'hover:border-purple-400 hover:shadow-lg hover:shadow-purple-500/15',
    topicTags: [
      'bg-purple-50/90 text-purple-900 border border-purple-200/80 hover:bg-purple-100/90 hover:border-purple-300',
      'bg-violet-50/90 text-violet-900 border border-violet-200/80 hover:bg-violet-100/90 hover:border-violet-300',
      'bg-fuchsia-50/90 text-fuchsia-900 border border-fuchsia-200/80 hover:bg-fuchsia-100/90 hover:border-fuchsia-300',
    ],
    defaultTopicTag: 'bg-purple-50/90 text-purple-900 border border-purple-200/80 hover:bg-purple-100/90',
    button: 'bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold shadow-md shadow-purple-500/25 hover:shadow-purple-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all',
  },

  // English Language & Comprehension (Emerald / Teal palette)
  english: {
    numberBadge: 'bg-emerald-50 text-emerald-700 border border-emerald-200/90 shadow-2xs',
    countBadge: 'bg-emerald-50/80 text-emerald-700 border border-emerald-200/60',
    cardBorderHover: 'hover:border-emerald-400 hover:shadow-lg hover:shadow-emerald-500/15',
    topicTags: [
      'bg-emerald-50/90 text-emerald-900 border border-emerald-200/80 hover:bg-emerald-100/90 hover:border-emerald-300',
      'bg-teal-50/90 text-teal-900 border border-teal-200/80 hover:bg-teal-100/90 hover:border-teal-300',
      'bg-cyan-50/90 text-cyan-900 border border-cyan-200/80 hover:bg-cyan-100/90 hover:border-cyan-300',
    ],
    defaultTopicTag: 'bg-emerald-50/90 text-emerald-900 border border-emerald-200/80 hover:bg-emerald-100/90',
    button: 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold shadow-md shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all',
  },

  // General Awareness / GK (Amber / Warm palette)
  general: {
    numberBadge: 'bg-amber-50 text-amber-800 border border-amber-200/90 shadow-2xs',
    countBadge: 'bg-amber-50/80 text-amber-800 border border-amber-200/60',
    cardBorderHover: 'hover:border-amber-400 hover:shadow-lg hover:shadow-amber-500/15',
    topicTags: [
      'bg-amber-50/90 text-amber-950 border border-amber-200/80 hover:bg-amber-100/90 hover:border-amber-300',
      'bg-orange-50/90 text-orange-950 border border-orange-200/80 hover:bg-orange-100/90 hover:border-orange-300',
      'bg-rose-50/90 text-rose-950 border border-rose-200/80 hover:bg-rose-100/90 hover:border-rose-300',
    ],
    defaultTopicTag: 'bg-amber-50/90 text-amber-950 border border-amber-200/80 hover:bg-amber-100/90',
    button: 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-black shadow-md shadow-amber-500/25 hover:shadow-amber-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all',
  },

  // Computer Knowledge / Tech (Cyan / Sky palette)
  computer: {
    numberBadge: 'bg-cyan-50 text-cyan-800 border border-cyan-200/90 shadow-2xs',
    countBadge: 'bg-cyan-50/80 text-cyan-800 border border-cyan-200/60',
    cardBorderHover: 'hover:border-cyan-400 hover:shadow-lg hover:shadow-cyan-500/15',
    topicTags: [
      'bg-cyan-50/90 text-cyan-950 border border-cyan-200/80 hover:bg-cyan-100/90 hover:border-cyan-300',
      'bg-sky-50/90 text-sky-950 border border-sky-200/80 hover:bg-sky-100/90 hover:border-sky-300',
      'bg-blue-50/90 text-blue-950 border border-blue-200/80 hover:bg-blue-100/90 hover:border-blue-300',
    ],
    defaultTopicTag: 'bg-cyan-50/90 text-cyan-950 border border-cyan-200/80 hover:bg-cyan-100/90',
    button: 'bg-gradient-to-r from-cyan-600 via-sky-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold shadow-md shadow-cyan-500/25 hover:shadow-cyan-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all',
  },

  // Fallback palette (Rose)
  rose: {
    numberBadge: 'bg-rose-50 text-rose-700 border border-rose-200/90 shadow-2xs',
    countBadge: 'bg-rose-50/80 text-rose-700 border border-rose-200/60',
    cardBorderHover: 'hover:border-rose-400 hover:shadow-lg hover:shadow-rose-500/15',
    topicTags: [
      'bg-rose-50/90 text-rose-950 border border-rose-200/80 hover:bg-rose-100/90 hover:border-rose-300',
      'bg-pink-50/90 text-pink-950 border border-pink-200/80 hover:bg-pink-100/90 hover:border-pink-300',
      'bg-red-50/90 text-red-950 border border-red-200/80 hover:bg-red-100/90 hover:border-red-300',
    ],
    defaultTopicTag: 'bg-rose-50/90 text-rose-950 border border-rose-200/80 hover:bg-rose-100/90',
    button: 'bg-gradient-to-r from-rose-600 via-pink-600 to-purple-600 hover:from-rose-500 hover:to-purple-500 text-white font-bold shadow-md shadow-rose-500/25 hover:shadow-rose-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all',
  },
};

const PALETTE_FALLBACKS = [
  THEMES.quant,
  THEMES.reasoning,
  THEMES.english,
  THEMES.general,
  THEMES.computer,
  THEMES.rose,
];

export function getSubjectDrillTheme(slug?: string, name?: string, index?: number): SubjectDrillTheme {
  const query = `${slug || ''} ${name || ''}`.toLowerCase();

  let matchedTheme = PALETTE_FALLBACKS[(index ?? 0) % PALETTE_FALLBACKS.length];

  if (query.includes('quant') || query.includes('math') || query.includes('arithmetic') || query.includes('numerical') || query.includes('algebra')) {
    matchedTheme = THEMES.quant;
  } else if (query.includes('reason') || query.includes('logic') || query.includes('intelligence') || query.includes('mental')) {
    matchedTheme = THEMES.reasoning;
  } else if (query.includes('english') || query.includes('verbal') || query.includes('comprehension') || query.includes('language') || query.includes('hindi')) {
    matchedTheme = THEMES.english;
  } else if (query.includes('general') || query.includes('awareness') || query.includes('gk') || query.includes('current') || query.includes('history') || query.includes('polity')) {
    matchedTheme = THEMES.general;
  } else if (query.includes('computer') || query.includes('it') || query.includes('tech')) {
    matchedTheme = THEMES.computer;
  }

  return {
    ...matchedTheme,
    getTopicTagClass: (tIdx: number) => matchedTheme.topicTags[tIdx % matchedTheme.topicTags.length] || matchedTheme.defaultTopicTag,
  };
}
