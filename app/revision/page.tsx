import type { Metadata } from 'next';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Spaced Revision Center & Mistakes Engine — TaiyariBook',
  description:
    'Retain key concepts and master previous errors with spaced repetition intervals (1d, 3d, 7d, 14d, 30d) for NEET, UPSC, SSC, and CUET on TaiyariBook.',
  canonicalPath: '/revision',
  noIndex: true,
});

export default function RevisionCenterPage() {
  const plannedFeatures = [
    {
      icon: 'clock',
      title: 'Spaced Repetition Algorithm',
      description: 'Scheduled re-testing intervals (1d, 3d, 7d, 14d, 30d) to cement memory retention scientifically.',
    },
    {
      icon: 'book',
      title: 'Automated Error Notebook',
      description: 'Questions missed during CBT mock tests and practice sets automatically cataloged for targeted re-drilling.',
    },
    {
      icon: 'award',
      title: 'Weak-Topic Diagnostics',
      description: 'Personalized identification of recurring errors by chapter and concept tag.',
    },
  ];

  return (
    <SectionComingSoon
      title="Spaced Revision Center & Mistakes Engine"
      subtitle="High-quality exam content is being prepared. Stay tuned."
      description="The spaced repetition engine will activate alongside our question banks and CBT mock series."
      plannedFeatures={plannedFeatures}
    />
  );
}
