import type { Metadata } from 'next';
import { PracticeSetsCatalogClient } from '@/components/practice-sets/PracticeSetsCatalogClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = constructMetadata({
  title: 'Interactive Practice Sets — UPSC, SSC & NEET | TaiyariBook',
  description:
    'Solve curated subject-wise and topic-wise practice sets for UPSC CSE, SSC CGL/CHSL, and NEET UG with timers, instant answer keys, and step-by-step explanations.',
  canonicalPath: '/practice-sets',
  keywords: [
    'SSC Practice Sets',
    'UPSC Prelims Practice Sets',
    'NEET MCQ Practice Sets',
    'Topic-wise Practice Tests',
  ],
});

export default function PracticeSetsPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Practice', url: '/pyqs' },
    { name: 'Practice Sets', url: '/practice-sets' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <PracticeSetsCatalogClient />
    </>
  );
}
