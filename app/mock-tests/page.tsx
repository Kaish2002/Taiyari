import type { Metadata } from 'next';
import { MockTestsCatalogClient } from '@/components/mock-tests/MockTestsCatalogClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Free Online Mock Test Series with All-India Rank & Performance Analytics',
  description:
    'Practice authentic CBT mock tests for NEET UG, UPSC CSE, SSC CGL, and CUET UG with timer simulations, negative marking, instant scorecards, and solution explanations.',
  canonicalPath: '/mock-tests',
  keywords: [
    'Online Mock Tests 2026',
    'Free CBT Mock Test Series',
    'NEET Full Length Mock Test',
    'UPSC Prelims Mock Test Series',
    'SSC CGL Tier 1 Mock Test Free',
    'CUET Practice Test Paper',
  ],
});

export default function MockTestsCatalogPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Practice', url: '/mock-tests' },
    { name: 'Mock Tests Series', url: '/mock-tests' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <MockTestsCatalogClient />
    </>
  );
}
