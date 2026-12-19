import type { Metadata } from 'next';
import { PYQCatalogClient } from '@/components/pyq/PYQCatalogClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const revalidate = 60;

export const metadata: Metadata = constructMetadata({
  title: 'Previous Year Question Papers (PYQs) with Solutions — UPSC, SSC, NEET',
  description:
    'Solve official shift-wise Previous Year Question Papers (PYQs) and interactive question banks for UPSC CSE, SSC CGL/CHSL, and NEET UG with verified answer keys and step-by-step explanations.',
  canonicalPath: '/pyqs',
  keywords: [
    'Previous Year Questions PDF',
    'PYQ Papers with Solutions',
    'SSC CGL Previous Year Papers',
    'NEET UG PYQs',
    'UPSC Prelims Question Papers',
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
