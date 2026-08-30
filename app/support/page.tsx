import type { Metadata } from 'next';
import { SupportClient } from '@/components/support/SupportClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Help Desk & Aspirant Support — TaiyariBook',
  description:
    'Need help with mock tests, PYQ solutions, question discrepancy reports, or account access? Contact the TaiyariBook student support desk.',
  canonicalPath: '/support',
});

export default function SupportPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Support', url: '/support' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <SupportClient />
    </>
  );
}
