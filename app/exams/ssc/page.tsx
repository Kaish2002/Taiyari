import type { Metadata } from 'next';
import { SSCExamContainer } from '@/components/exam/ssc/SSCExamContainer';
import { constructMetadata, getBreadcrumbJsonLd, getCourseJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'SSC Exams: CGL, CHSL, MTS, GD Syllabus, Pattern & Cut-offs',
  description:
    'Compare SSC CGL, CHSL, MTS, GD Constable, CPO, JE and Stenographer: syllabus, exam pattern, age limit, qualification, pay level and past cut-offs in one place.',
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
