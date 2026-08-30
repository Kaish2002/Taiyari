import type { Metadata } from 'next';
import { TopicPracticeClient } from '@/components/pyq/TopicPracticeClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Topic-wise PYQ Practice Drills & Question Bank — NEET, UPSC, SSC, CUET',
  description:
    'Customize your chapter-wise practice drills for NEET, UPSC, SSC, and CUET. Solve questions with instant step-by-step solutions, timer simulations, and topic mastery analytics.',
  canonicalPath: '/pyqs/practice',
  keywords: [
    'Topic-wise PYQ Practice',
    'Chapter wise Question Bank',
    'SSC CGL Quantitative Aptitude Drills',
    'NEET Physics Chapter Practice',
    'UPSC CSAT Topic Practice',
    'CUET Domain Test Drills',
  ],
});

export default function TopicPracticePage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Practice', url: '/pyqs' },
    { name: 'Topic-wise Practice', url: '/pyqs/practice' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <TopicPracticeClient />
    </>
  );
}
