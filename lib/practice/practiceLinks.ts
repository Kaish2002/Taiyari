/**
 * Links from the exam hubs into practice (mock tests, PYQs, subject practice).
 *
 * PRACTICE_LIVE says which of these are open to students. While a flag is false
 * the hub banners still link to the page, but show an "Opening soon" badge.
 * Flip a flag to true once that page has real questions and is un-gated.
 */
export const PRACTICE_LIVE = {
  mocks: true,
  pyqs: true,
  subjects: true,
} as const;

export type PracticeKind = keyof typeof PRACTICE_LIVE;

export const mockTestsHref = (examSlug: string) => `/mock-tests?exam=${encodeURIComponent(examSlug)}`;
export const practiceSetsHref = (examSlug: string) => `/practice-sets?exam=${encodeURIComponent(examSlug)}`;
/** The PYQ library, pre-searched for the exam (e.g. `ssc-cgl` → `?q=ssc+cgl`). */
export const pyqHref = (examSlug: string) =>
  `/pyqs?q=${encodeURIComponent(examSlug.replace(/-/g, ' ')).replace(/%20/g, '+')}`;
export const subjectHref = (examSlug: string, subjectSlug: string) =>
  `/exams/${encodeURIComponent(examSlug)}/${encodeURIComponent(subjectSlug)}`;

/** Subject slugs (subjects.slug) used by each launched exam's practice pages. */
export const EXAM_SUBJECTS = {
  ssc: [
    { name: 'Quantitative Aptitude', slug: 'quantitative-aptitude' },
    { name: 'Reasoning', slug: 'general-intelligence-reasoning' },
    { name: 'English', slug: 'english-comprehension' },
    { name: 'General Awareness', slug: 'general-awareness' },
  ],
  upsc: [
    { name: 'General Studies', slug: 'general-studies' },
    { name: 'CSAT', slug: 'csat' },
  ],
  neet: [
    { name: 'Physics', slug: 'physics' },
    { name: 'Chemistry', slug: 'chemistry' },
    { name: 'Biology', slug: 'biology' },
  ],
} as const;
