import type { Metadata } from 'next';
import { SSCExamContainer } from '@/components/exam/ssc/SSCExamContainer';
import { constructMetadata, getBreadcrumbJsonLd, getCourseJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'SSC Exams 2026 Preparation Hub — SSC CGL, CHSL, MTS, GD, CPO, JE',
  description:
    'Complete multi-exam portal for Staff Selection Commission (SSC) examinations including SSC CGL, CHSL, MTS & Havaldar, GD Constable, CPO Sub-Inspector, JE, Stenographer, and JHT. Access authentic PYQs, exam-specific CBT mock tests, official syllabi, cutoff trends, and vacancies.',
  canonicalPath: '/exams/ssc',
  keywords: [
    'SSC CGL 2026',
    'SSC CHSL 2026',
    'SSC MTS Havaldar 2026',
    'SSC GD Constable',
    'SSC CPO SI Delhi Police',
    'SSC JE Engineering',
    'SSC Stenographer Grade C D',
    'SSC JHT Hindi Translator',
    'SSC Selection Posts',
    'SSC PYQs Tier 1 Tier 2',
    'SSC CBT mock tests',
    'Staff Selection Commission exam calendar 2026',
  ],
});

export default function SSCExamPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: 'SSC Exams Hub', url: '/exams/ssc' },
  ]);

  const courseJsonLd = getCourseJsonLd({
    name: 'SSC Examination Preparation Ecosystem',
    description:
      'Prepare for SSC CGL, CHSL, MTS, GD Constable, CPO, and JE with shift-wise PYQs, full CBT mock tests, official cutoffs, and recruitment notifications.',
    url: '/exams/ssc',
  });

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={courseJsonLd} />
      <SSCExamContainer />
    </>
  );
}
