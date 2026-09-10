import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate Admin Request First
    const { authorized } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Instantiate Privileged Service-Role Supabase Client
    const supabase = getPyqServerSupabase();

    const body = await req.json().catch(() => ({}));
    const { jobId } = body;

    if (!jobId || typeof jobId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Valid jobId string is required.', code: 'INVALID_INPUT' },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 3. Fetch the target processing job with explicit projection
    const { data: job, error: jobErr } = await supabase
      .from('pyq_processing_jobs')
      .select('id, pdf_filename, pdf_storage_path, storage_bucket, status, year, tier, shift')
      .eq('id', jobId)
      .maybeSingle();

    if (jobErr) {
      return NextResponse.json(
        { success: false, error: `Database error: ${jobErr.message}`, code: 'DB_ERROR' },
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!job) {
      return NextResponse.json(
        { success: false, error: 'Processing job not found.', code: 'NOT_FOUND' },
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 4. Check for linked published paper to ensure we preserve its official assets
    const { data: linkedPapers } = await supabase
      .from('pyq_papers')
      .select('id, title, slug, pdf_storage_path, storage_bucket, total_questions')
      .or(`id.eq.${jobId},pdf_storage_path.eq.${job.pdf_storage_path || 'none'}`);

    const linkedPaper = linkedPapers && linkedPapers.length > 0 ? linkedPapers[0] : null;
    const isPublished = job.status === 'published' || Boolean(linkedPaper);

    // 5. Clean up Storage files safely (NEVER delete the published paper's generated PDF)
    const bucket = job.storage_bucket || 'documents';
    const pathsToDelete: string[] = [];

    // Only delete storage file if it is NOT the official published paper PDF
    if (job.pdf_storage_path && job.pdf_storage_path.trim() !== '') {
      const isOfficialPdf = linkedPaper && linkedPaper.pdf_storage_path === job.pdf_storage_path;
      if (!isOfficialPdf) {
        pathsToDelete.push(job.pdf_storage_path);
      } else {
        console.log(`[RemoveJobFile] Preserving official solved PDF at ${job.pdf_storage_path} for published paper ${linkedPaper.slug}.`);
      }
    }

    if (pathsToDelete.length > 0) {
      try {
        const { error: storageErr } = await supabase.storage.from(bucket).remove(pathsToDelete);
        if (storageErr) {
          console.error(`[RemoveJobFile] Storage file removal error for job ${jobId}:`, storageErr.message);
          return NextResponse.json(
            {
              success: false,
              error: `Storage cleanup failed: ${storageErr.message}. The source file was not removed.`,
              code: 'STORAGE_DELETE_FAILED',
            },
            { status: 502, headers: { 'Content-Type': 'application/json' } }
          );
        }
        console.log(`[RemoveJobFile] Successfully removed source storage file for job ${jobId}:`, pathsToDelete);
      } catch (storageException: any) {
        console.error(`[RemoveJobFile] Storage exception during file removal for job ${jobId}:`, storageException.message);
        return NextResponse.json(
          {
            success: false,
            error: `Storage exception: ${storageException.message || 'Unknown storage error'}.`,
            code: 'STORAGE_EXCEPTION',
          },
          { status: 502, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 6. Delete the processing job record only (preserves pyq_papers, questions, options, codes, images, and PDFs)
    const { error: deleteErr } = await supabase
      .from('pyq_processing_jobs')
      .delete()
      .eq('id', jobId);

    if (deleteErr) {
      return NextResponse.json(
        {
          success: false,
          error: `Failed to delete processing job record: ${deleteErr.message}`,
          code: 'DB_DELETE_FAILED',
        },
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[RemoveJobFile] Successfully deleted processing job ${jobId} (${job.pdf_filename}). Published paper preserved: ${isPublished}`);

    return NextResponse.json(
      {
        success: true,
        message: isPublished
          ? `Source document and ingestion record removed. Published paper "${linkedPaper?.slug || job.pdf_filename}" and all questions remain active.`
          : `Successfully removed file "${job.pdf_filename}" and all associated review data.`,
        deletedJobId: jobId,
        isPublished,
        preservedPaper: linkedPaper
          ? {
              id: linkedPaper.id,
              slug: linkedPaper.slug,
              totalQuestions: linkedPaper.total_questions,
              pdfAttached: Boolean(linkedPaper.pdf_storage_path),
            }
          : null,
      },
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[RemoveJobFile] Unexpected error:', err);
    const isMissingKey = err.message?.includes('SUPABASE_SERVICE_ROLE_KEY');
    return NextResponse.json(
      {
        success: false,
        error: isMissingKey
          ? 'Server configuration error: SUPABASE_SERVICE_ROLE_KEY is required for administrative operations.'
          : (err.message || 'Internal Server Error'),
        code: isMissingKey ? 'MISSING_SERVICE_ROLE_KEY' : 'INTERNAL_SERVER_ERROR',
      },
      {
        status: isMissingKey ? 503 : 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
