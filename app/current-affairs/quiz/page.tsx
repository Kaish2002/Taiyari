import type { Metadata } from 'next';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata, getBreadcrumbJsonLd, getQuizJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Daily Current Affairs Quiz with Timed CBT Format & Explanations',
  description:
    'Test your daily retention with the TaiyariBook 10-Question Daily Current Affairs Quiz. Sourced from authentic morning developments with timer and instant answer analysis.',
  canonicalPath: '/current-affairs/quiz',
  // Coming-soon placeholder: keep out of the index until real content ships (avoids thin-content signals).
  noIndex: true,
  keywords: [
    'Daily Current Affairs Quiz',
    '10 Question GK Quiz',
    'UPSC Daily MCQs',
    'SSC CGL Current Affairs Test',
    'Today Current Affairs Questions with Answers',
  ],
});

export default function CurrentAffairsQuizPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Current Affairs', url: '/current-affairs' },
    { name: 'Daily Quiz', url: '/current-affairs/quiz' },
  ]);

  const quizJsonLd = getQuizJsonLd({
    name: 'Daily 10-Question Current Affairs Quiz',
    description: 'Exam-focused daily current affairs quiz with 10 questions and timed CBT simulation.',
    educationalLevel: 'Competitive Examinations (UPSC, SSC, Banking, Railways)',
    url: '/current-affairs/quiz',
  });

  const plannedFeatures = [
    {
      icon: 'zap',
      title: 'Daily 10-Question Retention Quiz',
      description: 'Quick 10-minute speed tests based on the day\'s most crucial government and economic news.',
    },
    {
      icon: 'clock',
      title: 'Timed Examination Speed Simulation',
      description: 'Accurate timer simulation with per-question speed insights and negative marking evaluation.',
    },
    {
      icon: 'award',
      title: 'Static & General Knowledge Linkages',
      description: 'Deep-dive background notes connecting current developments with constitutional and syllabus concepts.',
    },
  ];

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={quizJsonLd} />
      <SectionComingSoon
        title="Daily Current Affairs Speed Quiz"
        subtitle="High-quality exam content is being prepared. Stay tuned."
        description="Our quiz editorial system is finalizing question generation and verification pipelines for daily news retention."
        plannedFeatures={plannedFeatures}
      />
    </>
  );
}
