import type { Metadata } from 'next';
import { PYQCatalogClient } from '@/components/pyq/PYQCatalogClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Previous Year Question Papers (PYQs) with Solutions — NEET, UPSC, SSC, CUET',
  description:
    'Download official shift-wise Previous Year Question Papers (PYQs) in PDF format and practice interactive question banks with verified official answer keys and step-by-step solutions.',
  canonicalPath: '/pyqs',
  keywords: [
    'Previous Year Questions PDF',
    'PYQ Papers with Solutions',
    'SSC CGL Previous Year Papers',
    'NEET UG PYQs 2024 2025',
    'UPSC Prelims Question Papers',
    'CUET UG Domain Question Papers',
    'Official Shift Question Papers India',
  ],
});

export default function PYQCatalogPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Practice', url: '/pyqs' },
    { name: 'Previous Year Question Papers', url: '/pyqs' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <PYQCatalogClient />
    </>
  );
}
