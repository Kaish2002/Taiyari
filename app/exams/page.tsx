import type { Metadata } from 'next';
import { ExamsCatalogClient } from '@/components/exam/ExamsCatalogClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Competitive Exams in India — Syllabus, PYQs, Mock Tests & Pattern',
  description:
    'Explore comprehensive exam hubs for SSC, Banking, Railways, Teaching, NEET UG, and UPSC Civil Services. Download shift PYQ PDFs and take online mock tests.',
  canonicalPath: '/exams',
  keywords: [
    'Competitive Exams India',
    'SSC CGL 2026 Exam Pattern',
    'NEET UG 2026 Preparation',
    'UPSC CSE Syllabus',
    'CUET UG 2026 Domain Papers',
    'Banking Exams IBPS PO SBI',
    'Railway RRB NTPC Recruitment',
  ],
});

export default function ExamsCatalogPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <ExamsCatalogClient />
    </>
  );
}
