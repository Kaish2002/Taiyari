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

    // 4. Strict Safety Guard: Never delete an already-published paper via the ingestion removal action
    if (job.status === 'published') {
      return NextResponse.json(
        {
          success: false,
          error:
            'Cannot remove an ingestion job that has already been published. The published paper and live candidate questions must be managed or archived via the PYQ Papers management console.',
          code: 'JOB_ALREADY_PUBLISHED',
        },
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 5. Secondary Safety Guard: Verify no live pyq_papers record references this job or its PDF
    const { data: linkedPaper } = await supabase
      .from('pyq_papers')
      .select('id, slug')
      .or(`id.eq.${jobId},pdf_storage_path.eq.${job.pdf_storage_path}`)
      .maybeSingle();

    if (linkedPaper) {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot remove file: Associated with active published PYQ paper "${linkedPaper.slug}".`,
          code: 'ASSOCIATED_WITH_ACTIVE_PAPER',
        },
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 6. Clean up Storage files safely
    const bucket = job.storage_bucket || 'documents';
    const pathsToDelete: string[] = [];

    if (job.pdf_storage_path && job.pdf_storage_path.trim() !== '') {
      pathsToDelete.push(job.pdf_storage_path);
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
        console.log(`[RemoveJobFile] Successfully removed storage files for job ${jobId}:`, pathsToDelete);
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

    // 7. Delete the processing job record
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

    console.log(`[RemoveJobFile] Successfully deleted processing job ${jobId} (${job.pdf_filename}).`);

    return NextResponse.json(
      {
        success: true,
        message: `Successfully removed file "${job.pdf_filename}" and all associated review data.`,
        deletedJobId: jobId,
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
