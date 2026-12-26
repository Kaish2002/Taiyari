import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { generateSignedPdfUrl } from '@/lib/pdf/storage/pdfStorageService';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { PAPER_PDFS, isPaperPdfKind } from '@/lib/pyq/paperPdfs';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/pdf/download
 * Authenticated admin download route for previewing/downloading PDFs attached
 * to processing jobs (pre-publication) or papers.
 *
 * Query Params:
 * - jobId or paperId: string (UUID or slug)
 * - format: 'json' (optional)
 */
export async function GET(req: NextRequest) {
  try {
    // 1. Authenticate Admin
    const { authorized } = await verifyAdminRequest({ permission: 'manage_content', request: req });
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Parse and sanitize identifier
    const searchParams = req.nextUrl.searchParams;
    const rawId = searchParams.get('jobId') || searchParams.get('paperId');

    if (!rawId || typeof rawId !== 'string' || rawId.trim() === '') {
      return NextResponse.json(
        { success: false, error: 'A valid "jobId" or "paperId" query parameter is required.', code: 'INVALID_INPUT' },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }


    const identifier = rawId.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);
    const supabase = getPyqServerSupabase();

    let storagePath: string | null = null;
    let storageBucket = 'documents';
    let filename: string | null = null;

    // 3. First check in pyq_processing_jobs
    if (isUuid) {
      const { data: job } = await supabase
        .from('pyq_processing_jobs')
        .select('id, pdf_filename, pdf_storage_path, storage_bucket')
        .eq('id', identifier)
        .maybeSingle();

      if (job && job.pdf_storage_path) {
        storagePath = job.pdf_storage_path;
        storageBucket = job.storage_bucket || 'documents';
        filename = job.pdf_filename;
      }
    }

    // 4. Fallback to pyq_papers (admin can view any paper's PDF regardless of publish status)
    if (!storagePath) {
      let paperQuery = supabase
        .from('pyq_papers')
        .select('id, title, slug, pdf_storage_path, question_pdf_path, question_pdf_path_hi, storage_bucket');

      if (isUuid) {
        paperQuery = paperQuery.eq('id', identifier);
      } else {
        paperQuery = paperQuery.eq('slug', identifier);
      }

      const { data: paper } = await paperQuery.maybeSingle();
      // ?type=paper or paper_hi: the PDF without solutions
      const type = searchParams.get('type');
      const path = paper?.[PAPER_PDFS[isPaperPdfKind(type) ? type : 'solved'].column];
      if (paper && path) {
        storagePath = path;
        storageBucket = paper.storage_bucket || 'documents';
        filename = `${paper.slug}.pdf`;
      }
    }

    if (!storagePath) {
      return NextResponse.json(
        { success: false, error: 'PDF not found or not yet generated for this record.', code: 'NOT_FOUND' },
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const isDownloadMode = searchParams.get('download') === 'true' || searchParams.get('action') === 'download';

    if (isDownloadMode) {
      const { data: fileBlob, error: downloadErr } = await supabase.storage
        .from(storageBucket)
        .download(storagePath);

      if (!downloadErr && fileBlob) {
        const arrayBuffer = await fileBlob.arrayBuffer();
        let safeFilename = (filename || 'taiyaribook-solved-paper.pdf').replace(/[^a-zA-Z0-9_.-]/g, '_');
        if (!safeFilename.toLowerCase().endsWith('.pdf')) {
          safeFilename = safeFilename.replace(/\.[a-zA-Z0-9]+$/, '') + '.pdf';
        }
        return new NextResponse(arrayBuffer, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${safeFilename}"`,
            'Content-Length': String(arrayBuffer.byteLength),
            'Cache-Control': 'no-cache',
          },
        });
      }
    }

    // 5. Generate signed URL (3600 seconds for admin review)
    const signedUrl = await generateSignedPdfUrl(storagePath, 3600, storageBucket);

    const wantsJson =
      searchParams.get('format') === 'json' ||
      req.headers.get('Accept')?.includes('application/json');

    if (wantsJson) {
      return NextResponse.json({
        success: true,
        downloadUrl: signedUrl,
        filename,
        storagePath,
      });
    }

    return NextResponse.redirect(signedUrl, { status: 307 });
  } catch (err: any) {
    console.error('[Admin PDF Download] Unhandled error:', err);
    const isMissingKey = err.message?.includes('SUPABASE_SERVICE_ROLE_KEY');
    return NextResponse.json(
      {
        success: false,
        error: isMissingKey
          ? 'Server configuration error: SUPABASE_SERVICE_ROLE_KEY is required for PDF operations.'
          : (err.message || 'Failed to process admin download request.'),
        code: isMissingKey ? 'MISSING_SERVICE_ROLE_KEY' : 'DOWNLOAD_FAILED',
      },
      { status: isMissingKey ? 503 : 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
