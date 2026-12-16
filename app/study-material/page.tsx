import type { Metadata } from 'next';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Free Study Materials, Formula Sheets & Notes PDF Download',
  description:
    'Download high-yield revision notes, quantitative aptitude formula sheets, static GK memory charts, and previous year syllabus breakdowns for NEET, UPSC, SSC, and CUET.',
  canonicalPath: '/study-material',
  // Coming-soon placeholder: keep out of the index until real content ships (avoids thin-content signals).
  noIndex: true,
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

  const plannedFeatures = [
    {
      icon: 'book',
      title: 'High-Yield Formula Handbooks',
      description: 'Comprehensive mathematical formulas, algebra shortcuts, and mensuration cheat sheets.',
    },
    {
      icon: 'zap',
      title: 'Static GK & Polity Revision Capsules',
      description: 'Constitutional articles, historical timelines, and geographic tables summarized for quick memory recall.',
    },
    {
      icon: 'download',
      title: 'Verified Official PDF Downloads',
      description: 'High-resolution, verified study documents stored securely in our official content repository.',
    },
  ];

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <SectionComingSoon
        title="Comprehensive Study Material & Revision Notes"
        subtitle="High-quality exam content is being prepared. Stay tuned."
        description="Our academic subject experts are compiling verified formula sheets, static GK capsules, and fast-track revision notes for upcoming 2026 examinations."
        plannedFeatures={plannedFeatures}
      />
    </>
  );
}
