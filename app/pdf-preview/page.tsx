import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPdfDocumentDataForPyq } from '@/lib/pdf/adapters/supabasePyqAdapter';
import { PDFPreviewClient } from '@/components/pdf/PDFPreviewClient';
import { resolveServerAdminAuth } from '@/lib/admin/serverAuth';

export const metadata: Metadata = {
  title: 'PYQ Solved Paper — PDF Preview | Taiyari Book',
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = 'force-dynamic';

/**
 * Internal print preview of a PYQ solved paper. The loader uses the service
 * role and can also render unpublished papers and in-review processing jobs
 * (with answers), so it is restricted to admins with verified 2FA.
 * Everyone else — and any missing paper — gets a plain 404.
 */
export default async function PdfPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ paperId?: string }>;
}) {
  const auth = await resolveServerAdminAuth();
  const isStaff = auth.authenticated && (auth.isAdmin || auth.isSuperAdmin || auth.isModerator) && auth.isMfaVerified;
  if (!isStaff) notFound();

  const { paperId } = await searchParams;
  if (!paperId) notFound();

  let paperData;
  try {
    paperData = await getPdfDocumentDataForPyq(paperId);
  } catch (err) {
    console.error('[pdf-preview] Could not load paper:', err);
    notFound();
  }

  return <PDFPreviewClient initialData={paperData} />;
}
