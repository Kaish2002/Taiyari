import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { getAdminStorageClient } from '@/lib/supabase/adminStorageClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const supabase = getPyqServerSupabase();

  try {
    // 1. Authenticate Admin Request
    const { authorized } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const { jobId } = body;

    if (!jobId || typeof jobId !== 'string') {
      return NextResponse.json({ error: 'Valid jobId string is required.' }, { status: 400 });
    }

    // 2. Fetch the target processing job
    const { data: job, error: jobErr } = await supabase
      .from('pyq_processing_jobs')
      .select('id, pdf_filename, pdf_storage_path, storage_bucket, status, year, tier, shift')
      .eq('id', jobId)
      .maybeSingle();

    if (jobErr) {
      return NextResponse.json({ error: `Database error: ${jobErr.message}` }, { status: 500 });
    }

    if (!job) {
      return NextResponse.json({ error: 'Processing job not found.' }, { status: 404 });
    }

    // 3. Strict Safety Guard: Never delete an already-published paper via the ingestion removal action
    if (job.status === 'published') {
      return NextResponse.json(
        {
          error:
            'Cannot remove an ingestion job that has already been published. The published paper and live candidate questions must be managed or archived via the PYQ Papers management console.',
        },
        { status: 409 }
      );
    }

    // 4. Secondary Safety Guard: Verify no live pyq_papers record references this job or its PDF
    const { data: linkedPaper } = await supabase
      .from('pyq_papers')
      .select('id, slug')
      .or(`id.eq.${jobId},pdf_storage_path.eq.${job.pdf_storage_path}`)
      .maybeSingle();

    if (linkedPaper) {
      return NextResponse.json(
        {
          error: `Cannot remove file: Associated with active published PYQ paper "${linkedPaper.slug}".`,
        },
        { status: 409 }
      );
    }

    // 5. Clean up Storage files
    const bucket = job.storage_bucket || 'documents';
    const pathsToDelete: string[] = [];

    if (job.pdf_storage_path) {
      // Clean up raw uploaded PDF or pre-publish solved PDF attached to this job
      pathsToDelete.push(job.pdf_storage_path);
    }

    if (pathsToDelete.length > 0) {
      try {
        const adminStorage = await getAdminStorageClient();
        const { error: storageErr } = await adminStorage.storage.from(bucket).remove(pathsToDelete);
        if (storageErr) {
          console.warn(`[RemoveJobFile] Storage file removal warning for job ${jobId}:`, storageErr.message);
        } else {
          console.log(`[RemoveJobFile] Successfully removed storage files for job ${jobId}:`, pathsToDelete);
        }
      } catch (storageException: any) {
        console.warn(`[RemoveJobFile] Storage exception during file removal for job ${jobId}:`, storageException.message);
      }
    }

    // 6. Delete the processing job record
    const { error: deleteErr } = await supabase
      .from('pyq_processing_jobs')
      .delete()
      .eq('id', jobId);

    if (deleteErr) {
      return NextResponse.json(
        { error: `Failed to delete processing job record: ${deleteErr.message}` },
        { status: 500 }
      );
    }

    console.log(`[RemoveJobFile] Successfully deleted processing job ${jobId} (${job.pdf_filename}).`);

    return NextResponse.json({
      success: true,
      message: `Successfully removed file "${job.pdf_filename}" and all associated review data.`,
      deletedJobId: jobId,
    });
  } catch (err: any) {
    console.error('[RemoveJobFile] Unexpected error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
