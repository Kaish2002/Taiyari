import type { Metadata } from 'next';
import { DisclaimerClient } from '@/components/disclaimer/DisclaimerClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Disclaimer | TaiyariBook',
  description:
    "Important information about TaiyariBook's independent status, exam information, educational content, external sources, and mock-test results.",
  canonicalPath: '/disclaimer',
});

export default function DisclaimerPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Disclaimer', url: '/disclaimer' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <DisclaimerClient />
    </>
  );
}
