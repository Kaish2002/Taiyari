import type { Metadata } from 'next';
import { TopicPracticeClient } from '@/components/pyq/TopicPracticeClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const revalidate = 60;

export const metadata: Metadata = constructMetadata({
  title: 'Topic-wise PYQ Practice Drills & Question Bank — UPSC, SSC, NEET',
  description:
    'Customize your chapter-wise practice drills for UPSC CSE, SSC CGL/CHSL, and NEET UG. Solve verified questions with instant step-by-step solutions, timer simulations, and topic mastery analytics.',
  canonicalPath: '/pyqs/practice',
  keywords: [
    'Topic-wise PYQ Practice',
    'Chapter wise Question Bank',
    'SSC CGL Quantitative Aptitude Drills',
    'NEET Physics Chapter Practice',
    'UPSC Prelims Topic Practice',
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
