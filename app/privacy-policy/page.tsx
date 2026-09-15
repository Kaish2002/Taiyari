import type { Metadata } from 'next';
import { PrivacyPolicyClient } from '@/components/privacy/PrivacyPolicyClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Privacy Policy | TaiyariBook',
  description:
    'Understand how TaiyariBook collects, uses, protects and manages personal data while providing competitive exam preparation and educational services.',
  canonicalPath: '/privacy-policy',
});

export default function PrivacyPolicyPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Privacy Policy', url: '/privacy-policy' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <PrivacyPolicyClient />
    </>
  );
}
