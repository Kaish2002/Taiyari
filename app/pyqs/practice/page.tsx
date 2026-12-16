import type { Metadata } from 'next';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Topic-wise PYQ Practice Drills & Question Bank — NEET, UPSC, SSC, CUET',
  description:
    'Customize your chapter-wise practice drills for NEET, UPSC, SSC, and CUET. Solve questions with instant step-by-step solutions, timer simulations, and topic mastery analytics.',
  canonicalPath: '/pyqs/practice',
  // Coming-soon placeholder: keep out of the index until real content ships (avoids thin-content signals).
  noIndex: true,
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

  const plannedFeatures = [
    {
      icon: 'award',
      title: 'Chapter & Topic Mastery Drills',
      description: 'Micro-drills targeting specific high-yield subjects and syllabus chapters.',
    },
    {
      icon: 'book',
      title: 'Difficulty-Adaptive Practice',
      description: 'Progress from foundational concepts to advanced multi-step application questions.',
    },
    {
      icon: 'sparkles',
      title: 'Instant Explanations & Shortcuts',
      description: 'Step-by-step methods, formula references, and mnemonic aids for every question.',
    },
  ];

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <SectionComingSoon
        title="Topic-wise Practice Drills & Question Bank"
        subtitle="High-quality exam content is being prepared. Stay tuned."
        description="Comprehensive chapter-wise question banks and adaptive practice engines are currently undergoing content verification."
        plannedFeatures={plannedFeatures}
      />
    </>
  );
}
