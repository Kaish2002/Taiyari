import type { Metadata } from 'next';
import { AboutClient } from '@/components/about/AboutClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'About TaiyariBook — India\'s Precision Exam Preparation Platform',
  description:
    'TaiyariBook is built for serious competitive exam aspirants across NEET UG, UPSC CSE, SSC CGL, and CUET UG with verified PYQs, realistic CBT mock tests, and daily current affairs.',
  canonicalPath: '/about',
});

export default function AboutUsPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'About Us', url: '/about' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <AboutClient />
    </>
  );
}
