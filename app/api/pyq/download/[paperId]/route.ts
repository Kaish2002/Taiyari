import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { generateSignedPdfUrl } from '@/lib/pdf/storage/pdfStorageService';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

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
 * - Only records with status = 'published' are publicly accessible.
 * - Non-published papers / jobs require authenticated admin authorization.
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

    // 1. Fetch paper from pyq_papers table
    let query = supabase
      .from('pyq_papers')
      .select('id, title, slug, pdf_storage_path, storage_bucket, download_count, status');

    if (isUuid) {
      query = query.eq('id', paperIdentifier);
    } else {
      query = query.eq('slug', paperIdentifier);
    }

    const { data: paper } = await query.maybeSingle();

    // 2. Verify published status for public access
    if (paper && paper.status !== 'published') {
      const { authorized } = await verifyAdminRequest();
      if (!authorized) {
        return NextResponse.json({ error: 'Solved question paper not found.' }, { status: 404 });
      }
    }

    // 3. If not found in pyq_papers, check if admin is accessing an in-review processing job
    if (!paper) {
      const { authorized } = await verifyAdminRequest();
      if (authorized && isUuid) {
        const { data: job } = await supabase
          .from('pyq_processing_jobs')
          .select('id, pdf_filename, pdf_storage_path, storage_bucket')
          .eq('id', paperIdentifier)
          .maybeSingle();

        if (job && job.pdf_storage_path) {
          const signedUrl = await generateSignedPdfUrl(job.pdf_storage_path, 3600, job.storage_bucket || 'documents');
          const wantsJson = req.nextUrl.searchParams.get('format') === 'json' || req.headers.get('Accept')?.includes('application/json');
          if (wantsJson) {
            return NextResponse.json({ downloadUrl: signedUrl, filename: job.pdf_filename });
          }
          return NextResponse.redirect(signedUrl, { status: 307 });
        }
      }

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
      await supabase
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
