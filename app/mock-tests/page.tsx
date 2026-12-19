import type { Metadata } from 'next';
import { MockTestsCatalogClient } from '@/components/mock-tests/MockTestsCatalogClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = constructMetadata({
  title: 'Online Mock Test Series with Scorecard & Analysis — UPSC, SSC, NEET',
  description:
    'Practice CBT mock tests for UPSC CSE, SSC CGL/CHSL, and NEET UG with official timers, negative marking, instant scorecards, and detailed solution explanations.',
  canonicalPath: '/mock-tests',
  keywords: [
    'Online Mock Tests 2026',
    'Free CBT Mock Test Series',
    'NEET Full Length Mock Test',
    'UPSC Prelims Mock Test Series',
    'SSC CGL Tier 1 Mock Test Free',
  ],
});

export default function MockTestsCatalogPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Practice', url: '/pyqs' },
    { name: 'Mock Tests Series', url: '/mock-tests' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <MockTestsCatalogClient />
    </>
  );
}
