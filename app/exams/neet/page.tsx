import type { Metadata } from 'next';
import { NEETExamContainer } from '@/components/exam/neet/NEETExamContainer';
import { constructMetadata, getBreadcrumbJsonLd, getCourseJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'NEET UG 2026 Preparation, Live Mock Tests (720M), PYQs & Syllabus',
  description:
    'Master NEET UG 2026 medical entrance conducted by NTA with live 720-mark CBT full mock tests, 180 questions (Physics, Chemistry, Botany, Zoology), authentic previous year papers with step-by-step solutions, NCERT notes, and MCC cutoff trends.',
  canonicalPath: '/exams/neet',
  keywords: [
    'NEET UG 2026',
    'NEET live mock test 720 marks',
    'NEET preparation',
    'NEET PYQs 2024 2025',
    'NEET Physics Chemistry Botany Zoology',
    'NEET 180 questions',
    'NTA NEET medical entrance',
    'AIIMS New Delhi cutoff ranks',
    'MCC 15% AIQ counselling',
    'NEET question bank with solutions',
  ],
});

export default function NEETExamPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: 'NEET UG 2026', url: '/exams/neet' },
  ]);

  const courseJsonLd = getCourseJsonLd({
    name: 'NEET UG 2026 Medical Entrance Preparation Program',
    description:
      'Master NEET UG with live 720-mark CBT full mock tests, 180 questions (Physics, Chemistry, Biology), authentic previous year papers with solutions, NCERT high-yield notes, and MCC cutoff trends.',
    url: '/exams/neet',
  });

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={courseJsonLd} />
      <NEETExamContainer />
    </>
  );
}
