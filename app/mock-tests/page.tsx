import type { Metadata } from 'next';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Free Online Mock Test Series with All-India Rank & Performance Analytics',
  description:
    'Practice authentic CBT mock tests for NEET UG, UPSC CSE, SSC CGL, and CUET UG with timer simulations, negative marking, instant scorecards, and solution explanations.',
  canonicalPath: '/mock-tests',
  // Coming-soon placeholder: keep out of the index until real content ships (avoids thin-content signals).
  noIndex: true,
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

  const plannedFeatures = [
    {
      icon: 'clock',
      title: 'Full CBT Simulation Engine',
      description: 'Accurate TCS/NTA exam interface with section countdown timers, palette states, and question review markings.',
    },
    {
      icon: 'award',
      title: 'All-India Rank & Percentile',
      description: 'Benchmark performance nationwide with sectional accuracy metrics, speed percentiles, and cutoff comparisons.',
    },
    {
      icon: 'check',
      title: 'Detailed Analytical Scorecard',
      description: 'Pinpoint weak topics, time sinks, and negative-marking deductions with comprehensive step-by-step solutions.',
    },
  ];

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <SectionComingSoon
        title="All-India Online CBT Mock Test Series"
        subtitle="High-quality exam content is being prepared. Stay tuned."
        description="Our examination engineering team is validating official exam patterns, negative marking schemes, and high-fidelity test simulations for upcoming 2026 cycles."
        plannedFeatures={plannedFeatures}
      />
    </>
  );
}
