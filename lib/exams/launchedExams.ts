/**
 * Exams that are live on TaiyariBook right now. Everything else stays in the
 * database but is hidden from navigation, the catalog, onboarding and the
 * sitemap until it is launched. To launch another exam, add it here.
 */
export interface LaunchedHub {
  key: 'ssc' | 'upsc' | 'neet';
  name: string;
  tagline: string;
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
    exams: 'Prelims, Mains, Interview',
    href: '/exams/upsc',
    categorySlugs: [],
    examSlugs: ['upsc', 'upsc-cse', 'upsc-cse-2026'],
  },
  {
    key: 'neet',
    name: 'NEET UG',
    tagline: 'Medical entrance — MBBS, BDS',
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

/** True when an exam (from the `exams` table) belongs to a launched hub. */
export function isLaunchedExam(exam: ExamLike | null | undefined): boolean {
  const slug = exam?.slug?.toLowerCase().trim();
  if (!slug) return false;
  const categorySlug = exam?.category?.slug?.toLowerCase().trim() ?? '';
  return LAUNCHED_HUBS.some(
    (hub) =>
      hub.examSlugs.includes(slug) ||
      (hub.examSlugPattern ? hub.examSlugPattern.test(slug) : false) ||
      (categorySlug !== '' && hub.categorySlugs.includes(categorySlug))
  );
}

/** Same check when only the slug is known (e.g. a URL segment). */
export function isLaunchedExamSlug(slug: string | null | undefined): boolean {
  return isLaunchedExam({ slug });
}

/** Category ids that contain at least one launched exam. */
export function launchedCategoryIds<T extends { category_id?: string | null } & ExamLike>(exams: T[]): Set<string> {
  return new Set(exams.filter(isLaunchedExam).map((e) => e.category_id).filter((id): id is string => Boolean(id)));
}
