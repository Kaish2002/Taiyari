import type { Metadata } from 'next';
import { CUETExamContainer } from '@/components/exam/cuet/CUETExamContainer';
import { constructMetadata, getBreadcrumbJsonLd, getCourseJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'CUET UG 2026 Preparation, PYQs, Mock Tests, 37 Subjects & Cutoff Trends',
  description:
    'Master CUET UG 2026 Common University Entrance Test conducted by NTA for Central Universities (DU, BHU, JNU, Jamia, AU). Access 13 Languages, 23 NCERT Domain Subjects, and General Aptitude Test PYQs, 50-Q mock tests, and university admission trends.',
  canonicalPath: '/exams/cuet',
  keywords: [
    'CUET UG 2026',
    'CUET preparation',
    'CUET PYQs 2025 2024',
    'CUET mock tests 50 questions',
    'CUET General Aptitude Test GAT',
    'CUET 23 domain subjects NCERT',
    'CUET 13 languages',
    'Delhi University DU CSAS cutoffs',
    'BHU UET admissions CUET',
    'NTA CUET entrance exam 2026',
    'Central University admission test',
  ],
});

export default function CUETExamPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: 'CUET UG 2026', url: '/exams/cuet' },
  ]);

  const courseJsonLd = getCourseJsonLd({
    name: 'CUET UG 2026 Central Universities Entrance Program',
    description:
      'Prepare for CUET UG Central Universities entrance with authentic previous year papers, domain-wise mock tests, and university admission cutoff trends.',
    url: '/exams/cuet',
  });

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={courseJsonLd} />
      <CUETExamContainer />
    </>
  );
}
