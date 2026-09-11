import React from 'react';
import { Metadata } from 'next';
import { getPdfDocumentDataForPyq } from '@/lib/pdf/adapters/supabasePyqAdapter';
import { PDFPreviewClient } from '@/components/pdf/PDFPreviewClient';

export const metadata: Metadata = {
  title: 'SSC CGL 2024 Tier-I Shift 1 Solved Paper — PDF Preview | Taiyari Book',
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = 'force-dynamic';

export default async function PdfPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ paperId?: string }>;
}) {
  const resolvedParams = await searchParams;
  // Default to real SSC CGL 2024 Tier 1 Shift 1 job ID in database
  const paperId = resolvedParams.paperId || '258be8e8-86b9-45f6-899e-04a0652eee05';
  const paperData = await getPdfDocumentDataForPyq(paperId);

  return <PDFPreviewClient initialData={paperData} />;
}
