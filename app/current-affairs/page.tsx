import type { Metadata } from 'next';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Daily Current Affairs for UPSC, SSC, Banking, Railways & Defence',
  description:
    'Read today\'s latest exam-relevant daily current affairs with video masterclasses, downloadable color-coded PDF capsules, and daily 10-question retention quizzes on TaiyariBook.',
  canonicalPath: '/current-affairs',
  // Coming-soon placeholder: keep out of the index until real content ships (avoids thin-content signals).
  noIndex: true,
  keywords: [
    'Daily Current Affairs 2026',
    'Current Affairs PDF Download',
    'Daily Current Affairs Quiz',
    'UPSC Current Affairs Notes',
    'SSC CGL Current Affairs Digest',
    'Banking General Awareness GK',
  ],
});

export default function CurrentAffairsFeedPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Current Affairs', url: '/current-affairs' },
  ]);

  const plannedFeatures = [
    {
      icon: 'sparkles',
      title: 'Daily Editorial & PIB News Synthesis',
      description: 'Exam-relevant national, international, banking, and government policy developments curated daily.',
    },
    {
      icon: 'award',
      title: 'Expert Video Masterclasses',
      description: 'Focused daily video capsules breaking down complex policy issues and current news analysis.',
    },
    {
      icon: 'book',
      title: 'Downloadable Color-Coded PDF Capsules',
      description: 'Monthly and weekly compilations designed for rapid revision before major exam dates.',
    },
  ];

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <SectionComingSoon
        title="Daily Current Affairs & Editorial Digest"
        subtitle="High-quality exam content is being prepared. Stay tuned."
        description="Our editorial research team is standardizing authentic daily PIB, The Hindu, and Indian Express digests with high-yield exam tagging."
        plannedFeatures={plannedFeatures}
      />
    </>
  );
}
