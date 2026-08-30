import type { Metadata } from 'next';
import { StudyMaterialClient } from '@/components/study-material/StudyMaterialClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Free Study Materials, Formula Sheets & Notes PDF Download',
  description:
    'Download high-yield revision notes, quantitative aptitude formula sheets, static GK memory charts, and previous year syllabus breakdowns for NEET, UPSC, SSC, and CUET.',
  canonicalPath: '/study-material',
  keywords: [
    'Study Material PDF Free Download',
    'Quantitative Aptitude Formula Sheet',
    'NEET Physics Short Notes PDF',
    'Static GK Revision Capsule',
    'UPSC Prelims Quick Revision Notes',
  ],
});

export default function StudyMaterialPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Study Material', url: '/study-material' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <StudyMaterialClient />
    </>
  );
}
