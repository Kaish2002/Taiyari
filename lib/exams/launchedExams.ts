/**
 * Exams that are live on TaiyariBook right now. Everything else stays in the
 * database but is hidden from navigation, the catalog, onboarding and the
 * sitemap until it is launched. To launch another exam, add it here.
 */
export interface LaunchedHub {
  key: 'ssc' | 'upsc' | 'neet';
  name: string;
  tagline: string;
  /** Body that conducts the exam (searchable on the PYQ library). */
  conductingBody: string;
  exams: string;
  href: string;
  /** Category slugs (exam_categories.slug) whose exams belong to this hub. */
  categorySlugs: readonly string[];
  /** Exam slugs that belong to this hub even outside those categories. */
  examSlugs: readonly string[];
  /** Pattern for exam slugs that belong to this hub (e.g. every `ssc-*` exam). */
  examSlugPattern?: RegExp;
}

export const LAUNCHED_HUBS: readonly LaunchedHub[] = [
  {
    key: 'ssc',
    name: 'SSC',
    tagline: 'Staff Selection Commission',
    conductingBody: 'Staff Selection Commission (SSC)',
    exams: 'CGL, CHSL, MTS, GD, CPO, JE',
    href: '/exams/ssc',
    categorySlugs: ['ssc'],
    examSlugs: ['ssc'],
    examSlugPattern: /^ssc(-|$)/,
  },
  {
    key: 'upsc',
    name: 'UPSC CSE',
    tagline: 'Civil Services — IAS, IPS, IFS',
    conductingBody: 'Union Public Service Commission (UPSC)',
    exams: 'Prelims, Mains, Interview',
    href: '/exams/upsc',
    categorySlugs: [],
    examSlugs: ['upsc', 'upsc-cse', 'upsc-cse-2026'],
  },
  {
    key: 'neet',
    name: 'NEET UG',
    tagline: 'Medical entrance — MBBS, BDS',
    conductingBody: 'National Testing Agency (NTA)',
    exams: 'Physics, Chemistry, Biology',
    href: '/exams/neet',
    categorySlugs: [],
    examSlugs: ['neet', 'neet-ug'],
  },
];

type ExamLike = {
  slug?: string | null;
  category?: { slug?: string | null } | null;
};

/** The launched hub an exam belongs to, or null when it is not launched. */
export function launchedHubFor(exam: ExamLike | null | undefined): LaunchedHub | null {
  const slug = exam?.slug?.toLowerCase().trim();
  if (!slug) return null;
  const categorySlug = exam?.category?.slug?.toLowerCase().trim() ?? '';
  return (
    LAUNCHED_HUBS.find(
      (hub) =>
        hub.examSlugs.includes(slug) ||
        (hub.examSlugPattern ? hub.examSlugPattern.test(slug) : false) ||
        (categorySlug !== '' && hub.categorySlugs.includes(categorySlug))
    ) ?? null
  );
}

/** True when an exam (from the `exams` table) belongs to a launched hub. */
export function isLaunchedExam(exam: ExamLike | null | undefined): boolean {
  return launchedHubFor(exam) !== null;
}

/** Same check when only the slug is known (e.g. a URL segment). */
export function isLaunchedExamSlug(slug: string | null | undefined): boolean {
  return isLaunchedExam({ slug });
}

/** Category ids that contain at least one launched exam. */
export function launchedCategoryIds<T extends { category_id?: string | null } & ExamLike>(exams: T[]): Set<string> {
  return new Set(exams.filter(isLaunchedExam).map((e) => e.category_id).filter((id): id is string => Boolean(id)));
}

/**
 * Only the launched exams, for admin pickers. `keepIds` keeps exams that a
 * record being edited already points at, so its select doesn't go blank.
 */
export function launchedExamsOnly<T extends ExamLike & { id?: string | null }>(
  exams: readonly T[] | null | undefined,
  keepIds: readonly (string | null | undefined)[] = []
): T[] {
  const keep = new Set(keepIds.filter(Boolean));
  return (exams ?? []).filter((e) => isLaunchedExam(e) || (e.id ? keep.has(e.id) : false));
}
