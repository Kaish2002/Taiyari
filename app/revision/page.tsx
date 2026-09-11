import type { Metadata } from 'next';
import { RevisionCenterClient } from '@/components/revision/RevisionCenterClient';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Spaced Revision Center & Mistakes Engine — TaiyariBook',
  description:
    'Retain key concepts and master previous errors with spaced repetition intervals (1d, 3d, 7d, 14d, 30d) for NEET, UPSC, SSC, and CUET on TaiyariBook.',
  canonicalPath: '/revision',
  noIndex: true,
});

export default function RevisionCenterPage() {
  return <RevisionCenterClient />;
}
