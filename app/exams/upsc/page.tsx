import type { Metadata } from 'next';
import { Fraunces } from 'next/font/google';
import { UPSCExamContainer } from '@/components/exam/upsc/UPSCExamContainer';
import { constructMetadata, getBreadcrumbJsonLd, getCourseJsonLd, JsonLdScript } from '@/lib/seo';

// Classic serif for the UPSC hub's headings (loaded on this page only).
const upscSerif = Fraunces({ subsets: ['latin'], variable: '--font-upsc-serif', display: 'swap', weight: ['600', '700'], style: ['normal', 'italic'] });

export const metadata: Metadata = constructMetadata({
  title: 'UPSC Civil Services (CSE) 2026 Preparation — Prelims GS & CSAT PYQs',
  description:
    'Master UPSC Civil Services Examination (IAS, IPS, IFS, IRS) with authentic GS Paper 1 & CSAT Paper 2 PYQs, daily current affairs analysis, Mains syllabus breakdown, optional subjects guidance, and official cutoff benchmarks.',
  canonicalPath: '/exams/upsc',
  keywords: [
    'UPSC CSE 2026',
    'UPSC Civil Services preparation',
    'IAS IPS IFS preparation',
    'UPSC Prelims GS 1 PYQs',
    'UPSC CSAT Paper 2 practice',
    'UPSC Mains syllabus',
    'UPSC Optional subjects',
    'UPSC cut off marks',
    'Union Public Service Commission',
    'Civil Services Examination India',
  ],
});

export default function UPSCExamPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: 'UPSC Civil Services', url: '/exams/upsc' },
  ]);

  const courseJsonLd = getCourseJsonLd({
    name: 'UPSC Civil Services Examination (CSE) Preparation Program',
    description:
      'Prepare for UPSC Civil Services with authentic Prelims PYQs, CSAT practice drills, Mains syllabus breakdowns, and official cut-off trends.',
    url: '/exams/upsc',
  });

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={courseJsonLd} />
      <div className={upscSerif.variable}>
        <UPSCExamContainer />
      </div>
    </>
  );
}
