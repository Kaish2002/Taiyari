/**
 * Standard marking schemes for launched exams, used when a paper or its
 * questions do not carry their own values (the import does not set them,
 * and `questions.marks` / `negative_marks` default to 2 / 0.5 in the DB).
 */

export interface MarkingScheme {
  /** Display name of the scheme, e.g. "NEET UG". */
  label: string;
  marks: number;
  negative: number;
  /** Paper duration; omitted when it varies by paper. */
  durationMinutes?: number;
}

/** DB column defaults for questions.marks / questions.negative_marks. */
export const DB_DEFAULT_MARKS = 2;
export const DB_DEFAULT_NEGATIVE = 0.5;

interface PaperInfo {
  examSlug?: string | null;
  tier?: string | null;
  shift?: string | null;
  title?: string | null;
}

const has = (text: string, ...words: RegExp[]) => words.some((w) => w.test(text));

/** The standard scheme for a paper, or null when the exam has none on file. */
export function resolveMarkingScheme(paper: PaperInfo): MarkingScheme | null {
  const slug = (paper.examSlug ?? '').toLowerCase().trim();
  const text = [paper.tier, paper.shift, paper.title].filter(Boolean).join(' ').toLowerCase().replace(/[-_]+/g, ' ');
  const tier2 = has(text, /\btier\s*(2|ii)\b/);

  if (slug === 'neet' || slug === 'neet-ug') {
    return { label: 'NEET UG', marks: 4, negative: 1, durationMinutes: 180 };
  }

  if (slug === 'upsc' || slug.startsWith('upsc-cse')) {
    if (has(text, /\bcsat\b/, /\bpaper\s*(2|ii)\b/, /\bgs\s*paper\s*(2|ii)\b/)) {
      return { label: 'UPSC Prelims CSAT', marks: 2.5, negative: 0.83, durationMinutes: 120 };
    }
    return { label: 'UPSC Prelims GS Paper I', marks: 2, negative: 0.66, durationMinutes: 120 };
  }

  if (slug === 'ssc-cgl' || slug === 'ssc-chsl') {
    const name = slug === 'ssc-cgl' ? 'SSC CGL' : 'SSC CHSL';
    if (tier2) return { label: `${name} Tier 2`, marks: 3, negative: 1 };
    return { label: `${name} Tier 1`, marks: 2, negative: 0.5, durationMinutes: 60 };
  }

  if (slug === 'ssc-gd') {
    return { label: 'SSC GD', marks: 2, negative: 0.25, durationMinutes: 60 };
  }

  if (slug === 'ssc-cpo') {
    if (has(text, /\bpaper\s*(2|ii)\b/)) return { label: 'SSC CPO Paper II', marks: 1, negative: 0.25, durationMinutes: 120 };
    return { label: 'SSC CPO Paper I', marks: 1, negative: 0.25, durationMinutes: 120 };
  }

  return null;
}

/**
 * Marks for one question: the question's own values win when they were set
 * on purpose; the DB defaults (2 / 0.5) or missing values give way to the
 * exam's scheme.
 */
export function questionMarks(
  raw: { marks?: number | null; negative?: number | null },
  scheme: MarkingScheme | null
): { marks: number; negative: number } {
  const m = raw.marks;
  const n = raw.negative;
  const unset = m == null || n == null || (m === DB_DEFAULT_MARKS && n === DB_DEFAULT_NEGATIVE);
  if (scheme && unset) return { marks: scheme.marks, negative: scheme.negative };
  return { marks: m ?? scheme?.marks ?? 1, negative: Math.abs(n ?? scheme?.negative ?? 0) };
}
