export interface ExamResultItem {
  id: string;
  slug: string;
  examName: string;
  resultTitle: string;
  stage: string;
  status: 'declared' | 'upcoming';
  declaredDate: string; // ISO format e.g. '2026-09-08' for strict chronological sorting
  declaredDateFormatted: string; // User-friendly formatted date e.g. '08 September 2026'
  description: string;
  resultUrl: string; // Dedicated result route: /results/${slug}
  cutoffUrl?: string;
  officialUrl?: string;
  scorecardUrl?: string;
  meritListUrl?: string;
  pdfUrl?: string;
  isFeatured?: boolean;
}

/**
 * Declared and upcoming examination results data repository.
 * Only results marked as 'declared' are displayed on the homepage.
 * Sorted automatically by declaredDate, newest first.
 */
export const examResultsData: ExamResultItem[] = [
  {
    id: 'ssc-cgl-2026-tier-1',
    slug: 'ssc-cgl-2026-tier-1',
    examName: 'SSC CGL 2026',
    resultTitle: 'SSC CGL 2026 Tier 1 Result',
    stage: 'Tier 1 Examination',
    status: 'declared',
    declaredDate: '2026-09-08',
    declaredDateFormatted: '08 September 2026',
    description: 'Staff Selection Commission has officially declared the Combined Graduate Level (Tier 1) Examination results along with category-wise cut-off marks, candidate scorecards, and roll-number wise qualified merit lists for Tier 2.',
    resultUrl: '/results/ssc-cgl-2026-tier-1',
    cutoffUrl: '/results/ssc-cgl-2026-tier-1#cutoff',
    officialUrl: 'https://ssc.gov.in',
    scorecardUrl: 'https://ssc.gov.in',
    meritListUrl: '/results/ssc-cgl-2026-tier-1#merit-list',
    pdfUrl: '/ssc-cgl-pyq-demo.pdf',
    isFeatured: true,
  },
  {
    id: 'ibps-po-2026-prelims',
    slug: 'ibps-po-2026-prelims',
    examName: 'IBPS PO 2026',
    resultTitle: 'IBPS PO 2026 Prelims Result',
    stage: 'Preliminary Examination (CRP PO/MT-XIV)',
    status: 'declared',
    declaredDate: '2026-09-05',
    declaredDateFormatted: '05 September 2026',
    description: 'Institute of Banking Personnel Selection has released the online preliminary examination scores and shortlist status of candidates appearing for the upcoming Mains examination.',
    resultUrl: '/results/ibps-po-2026-prelims',
    cutoffUrl: '/results/ibps-po-2026-prelims#cutoff',
    officialUrl: 'https://ibps.in',
    scorecardUrl: 'https://ibps.in',
    meritListUrl: '/results/ibps-po-2026-prelims#merit-list',
    pdfUrl: '/ssc-cgl-pyq-demo.pdf',
    isFeatured: false,
  },
  {
    id: 'rrb-ntpc-2026-cbt-1',
    slug: 'rrb-ntpc-2026-cbt-1',
    examName: 'RRB NTPC 2026',
    resultTitle: 'RRB NTPC 2026 CBT 1 Result',
    stage: '1st Stage Computer Based Test (CBT-1)',
    status: 'declared',
    declaredDate: '2026-09-01',
    declaredDateFormatted: '01 September 2026',
    description: 'Railway Recruitment Boards have announced normalized scores and region-wise category cut-off marks for Graduate and Undergraduate level posts under CEN 01/2026.',
    resultUrl: '/results/rrb-ntpc-2026-cbt-1',
    cutoffUrl: '/results/rrb-ntpc-2026-cbt-1#cutoff',
    officialUrl: 'https://rrbcdg.gov.in',
    scorecardUrl: 'https://rrbcdg.gov.in',
    meritListUrl: '/results/rrb-ntpc-2026-cbt-1#merit-list',
    pdfUrl: '/ssc-cgl-pyq-demo.pdf',
    isFeatured: false,
  },
  {
    id: 'upsc-cds-2-2026-written',
    slug: 'upsc-cds-2-2026-written',
    examName: 'UPSC CDS 2026',
    resultTitle: 'UPSC CDS (II) 2026 Written Result',
    stage: 'Combined Defence Services Written Exam',
    status: 'declared',
    declaredDate: '2026-08-28',
    declaredDateFormatted: '28 August 2026',
    description: 'Union Public Service Commission has published the roll-number wise qualified list of aspirants for interview by the Services Selection Board (SSB) of the Ministry of Defence.',
    resultUrl: '/results/upsc-cds-2-2026-written',
    cutoffUrl: '/results/upsc-cds-2-2026-written#cutoff',
    officialUrl: 'https://upsc.gov.in',
    scorecardUrl: 'https://upsc.gov.in',
    meritListUrl: '/results/upsc-cds-2-2026-written#merit-list',
    pdfUrl: '/ssc-cgl-pyq-demo.pdf',
    isFeatured: false,
  },
  // Upcoming result to verify that undeclared results are excluded
  {
    id: 'ssc-chsl-2026-tier-1',
    slug: 'ssc-chsl-2026-tier-1',
    examName: 'SSC CHSL 2026',
    resultTitle: 'SSC CHSL 2026 Tier 1 Result',
    stage: 'Tier 1 Examination',
    status: 'upcoming',
    declaredDate: '2026-09-30',
    declaredDateFormatted: '30 September 2026 (Expected)',
    description: 'Evaluation in progress. Answer key representations under review.',
    resultUrl: '/results/ssc-chsl-2026-tier-1',
    officialUrl: 'https://ssc.gov.in',
    isFeatured: false,
  },
];

/**
 * Returns the latest declared examination results, sorted chronologically by declaredDate (newest first).
 * Excludes any upcoming or undeclared results.
 */
export function getLatestDeclaredResults(limit = 4): ExamResultItem[] {
  return examResultsData
    .filter((result) => result.status === 'declared')
    .sort((a, b) => new Date(b.declaredDate).getTime() - new Date(a.declaredDate).getTime())
    .slice(0, limit);
}

/**
 * Look up a declared result by its unique slug or ID.
 */
export function getResultBySlug(slug: string): ExamResultItem | undefined {
  return examResultsData.find((result) => result.slug === slug || result.id === slug);
}
