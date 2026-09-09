import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { getAdminStorageClient } from '@/lib/supabase/adminStorageClient';
import { generateSignedPdfUrl } from '@/lib/pdf/storage/pdfStorageService';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ paperId: string }>;
}

/**
 * GET /api/pyq/download/[paperId]
 * Public download endpoint for published PYQ Solved PDFs.
 * Securely generates a temporary signed URL for the private 'documents' bucket
 * and redirects (or returns JSON) while incrementing the download count.
 *
 * Security Controls:
 * - Strictly accessible ONLY for published pyq_papers records (status = 'published').
 * - Processing jobs and draft/unpublished papers return 404 Not Found.
 * - Strict parameter sanitization prevents query injection.
 * - Time-limited signed URLs (1800s); no permanent signed URLs stored.
 * - Server errors do not leak internal system details in production.
 */
export async function GET(req: NextRequest, { params }: RouteContext) {
  try {
    const resolvedParams = await params;
    const rawId = resolvedParams.paperId;

    if (!rawId || typeof rawId !== 'string' || rawId.trim() === '') {
      return NextResponse.json({ error: 'Valid paper identifier is required.' }, { status: 400 });
    }

    // Sanitize identifier to prevent injection
    const paperIdentifier = rawId.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(paperIdentifier);
    const supabase = getPyqServerSupabase();

    // 1. Fetch paper strictly from pyq_papers table with status = 'published'
    let query = supabase
      .from('pyq_papers')
      .select('id, title, slug, pdf_storage_path, storage_bucket, download_count, status')
      .eq('status', 'published');

    if (isUuid) {
      query = query.eq('id', paperIdentifier);
    } else {
      query = query.eq('slug', paperIdentifier);
    }

    const { data: paper } = await query.maybeSingle();

    // 2. Reject if no published paper found (drafts, jobs, and non-existent IDs return 404)
    if (!paper) {
      return NextResponse.json({ error: 'Solved question paper not found.' }, { status: 404 });
    }

    // 4. Verify that a solved PDF is actually attached
    if (!paper.pdf_storage_path) {
      return NextResponse.json(
        { error: 'No solved PDF document is currently attached to this paper.' },
        { status: 404 }
      );
    }

    // 5. Generate secure temporary signed URL (valid for 30 minutes)
    const bucket = paper.storage_bucket || 'documents';
    const signedUrl = await generateSignedPdfUrl(paper.pdf_storage_path, 1800, bucket);

    // 6. Increment download count only after signed URL generation succeeds
    try {
      const adminClient = await getAdminStorageClient();
      await adminClient
        .from('pyq_papers')
        .update({ download_count: (paper.download_count || 0) + 1 })
        .eq('id', paper.id);
    } catch (countErr) {
      console.warn('[PYQ Download] Could not increment download count:', countErr);
    }

    // 7. Handle JSON request vs Browser Redirect
    const wantsJson =
      req.nextUrl.searchParams.get('format') === 'json' ||
      req.headers.get('Accept')?.includes('application/json');

    if (wantsJson) {
      return NextResponse.json({
        success: true,
        paperId: paper.id,
        title: paper.title,
        downloadUrl: signedUrl,
        expiresInSeconds: 1800,
      });
    }

    // Redirect browser directly to the signed URL
    return NextResponse.redirect(signedUrl, {
      status: 307,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (err: any) {
    console.error('[PYQ Download] Unhandled error:', err);
    return NextResponse.json(
      {
        error: 'Failed to process document download request.',
        details: process.env.NODE_ENV === 'development' ? err.message : undefined,
      },
      { status: 500 }
    );
  }
}
