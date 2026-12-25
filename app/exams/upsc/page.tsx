import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { UPSCExamContainer } from '@/components/exam/upsc/UPSCExamContainer';
import { constructMetadata, getBreadcrumbJsonLd, getCourseJsonLd, JsonLdScript } from '@/lib/seo';

// Classic serif for the UPSC hub's headings (loaded on this page only).
const upscSerif = localFont({
  src: [
    { path: '../../fonts/Fraunces-latin.woff2', weight: '400 900', style: 'normal' },
    { path: '../../fonts/Fraunces-italic-latin.woff2', weight: '400 900', style: 'italic' },
  ],
  variable: '--font-upsc-serif',
  display: 'swap',
});

export const metadata: Metadata = constructMetadata({
  title: 'UPSC CSE: Syllabus, Exam Pattern, Cut-offs & Prelims PYQs',
  description:
    'UPSC Civil Services (IAS, IPS, IFS) syllabus, exam pattern, eligibility and cut-offs for Prelims and Mains, with solved GS and CSAT previous year papers.',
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
