import type { Metadata } from 'next';
import { TermsClient } from '@/components/terms/TermsClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Terms of Service | TaiyariBook',
  description:
    'Terms governing access to and use of the TaiyariBook educational and competitive-exam preparation platform.',
  canonicalPath: '/terms',
});

export default function TermsPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Terms of Service', url: '/terms' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <TermsClient />
    </>
  );
}
