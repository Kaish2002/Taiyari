import type { Metadata } from 'next';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Previous Year Question Papers (PYQs) with Solutions — NEET, UPSC, SSC, CUET',
  description:
    'Download official shift-wise Previous Year Question Papers (PYQs) in PDF format and practice interactive question banks with verified official answer keys and step-by-step solutions.',
  canonicalPath: '/pyqs',
  // Coming-soon placeholder: keep out of the index until real content ships (avoids thin-content signals).
  noIndex: true,
  keywords: [
    'Previous Year Questions PDF',
    'PYQ Papers with Solutions',
    'SSC CGL Previous Year Papers',
    'NEET UG PYQs 2024 2025',
    'UPSC Prelims Question Papers',
    'CUET UG Domain Question Papers',
    'Official Shift Question Papers India',
  ],
});

export default function PYQCatalogPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Practice', url: '/pyqs' },
    { name: 'Previous Year Question Papers', url: '/pyqs' },
  ]);

  const plannedFeatures = [
    {
      icon: 'file',
      title: 'Original Shift-Wise Question Papers',
      description: 'Official test papers from recent examination cycles with authentic formatting and question IDs.',
    },
    {
      icon: 'check',
      title: 'Verified Official Answer Keys',
      description: 'Every question cross-referenced with final answer keys and detailed bilingual explanations.',
    },
    {
      icon: 'download',
      title: 'Free Print-Friendly PDF Downloads',
      description: 'Clean, ad-free PDFs designed for offline revision, mock timing, and physical annotation.',
    },
  ];

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <SectionComingSoon
        title="Previous Year Question (PYQ) Papers"
        subtitle="High-quality exam content is being prepared. Stay tuned."
        description="Our academic curation team is digitizing, structuring, and verifying shift-wise question papers across SSC, UPSC, Banking, NEET, and CUET."
        plannedFeatures={plannedFeatures}
      />
    </>
  );
}
