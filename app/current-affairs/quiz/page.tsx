import type { Metadata } from 'next';
import { CurrentAffairsQuizClient } from '@/components/current-affairs/CurrentAffairsQuizClient';
import { constructMetadata, getBreadcrumbJsonLd, getQuizJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Daily Current Affairs Quiz with Timed CBT Format & Explanations',
  description:
    'Test your daily retention with the TaiyariBook 10-Question Daily Current Affairs Quiz. Sourced from authentic morning developments with timer and instant answer analysis.',
  canonicalPath: '/current-affairs/quiz',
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

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={quizJsonLd} />
      <CurrentAffairsQuizClient />
    </>
  );
}
