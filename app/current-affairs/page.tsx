import type { Metadata } from 'next';
import { CurrentAffairsHubClient } from '@/components/current-affairs/CurrentAffairsHubClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Daily Current Affairs for UPSC, SSC, Banking, Railways & Defence',
  description:
    'Read today\'s latest exam-relevant daily current affairs with video masterclasses, downloadable color-coded PDF capsules, and daily 10-question retention quizzes on TaiyariBook.',
  canonicalPath: '/current-affairs',
  keywords: [
    'Daily Current Affairs 2026',
    'Current Affairs PDF Download',
    'Daily Current Affairs Quiz',
    'UPSC Current Affairs Notes',
    'SSC CGL Current Affairs Digest',
    'Banking General Awareness GK',
  ],
});

export default function CurrentAffairsFeedPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Current Affairs', url: '/current-affairs' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <CurrentAffairsHubClient />
    </>
  );
}
