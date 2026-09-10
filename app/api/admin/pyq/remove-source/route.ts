import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

export interface SessionRemovalResult {
  jobId: string;
  filename: string;
  success: boolean;
  classification: 'SOURCE_ONLY' | 'PUBLISHED' | 'PUBLISHED_WITH_PDF' | 'DRAFT' | 'PROCESSING' | 'FAILED';
  isPublished: boolean;
  storageFilesRemoved: string[];
  preservedPaper?: {
    id: string;
    slug: string;
    title?: string;
    totalQuestions?: number;
    pdfAttached?: boolean;
    pdfStoragePath?: string;
  } | null;
  error?: string;
}

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate Admin Request First
    const { authorized, userId } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Instantiate Privileged Service-Role Supabase Client
    const supabase = getPyqServerSupabase();

    const body = await req.json().catch(() => ({}));
    let jobIds: string[] = [];

    if (Array.isArray(body.jobIds) && body.jobIds.length > 0) {
      jobIds = body.jobIds.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0);
    } else if (typeof body.jobId === 'string' && body.jobId.trim().length > 0) {
      jobIds = [body.jobId.trim()];
    }

    if (jobIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Valid jobId or jobIds array is required.', code: 'INVALID_INPUT' },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 3. Fetch all requested jobs with explicit projection
    const { data: jobs, error: jobsErr } = await supabase
      .from('pyq_processing_jobs')
      .select('id, pdf_filename, pdf_storage_path, storage_bucket, status, year, tier, shift, exam_id, exam_date, raw_extracted_text, created_at, pyq_paper_id')
      .in('id', jobIds);

    if (jobsErr) {
      return NextResponse.json(
        { success: false, error: `Database error fetching jobs: ${jobsErr.message}`, code: 'DB_ERROR' },
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!jobs || jobs.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No matching PYQ processing jobs found.', code: 'NOT_FOUND' },
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const results: SessionRemovalResult[] = [];
    let totalStorageRemovedCount = 0;

    for (const job of jobs) {
      try {
        // 4. Resolve any linked published paper to guarantee absolute asset protection
        let linkedPaper: any = null;
        if (job.pyq_paper_id) {
          const { data: lp } = await supabase
            .from('pyq_papers')
            .select('id, title, slug, pdf_storage_path, storage_bucket, total_questions, status')
            .eq('id', job.pyq_paper_id)
            .maybeSingle();
          linkedPaper = lp;
        }
        if (!linkedPaper) {
          const { data: linkedPapers } = await supabase
            .from('pyq_papers')
            .select('id, title, slug, pdf_storage_path, storage_bucket, total_questions, status')
            .or(`job_id.eq.${job.id},id.eq.${job.id},pdf_storage_path.eq.${job.pdf_storage_path || 'none'}`)
            .limit(1);
          linkedPaper = linkedPapers && linkedPapers.length > 0 ? linkedPapers[0] : null;
        }

        const isPublished = Boolean(linkedPaper) || job.status === 'published';
        const hasPdf = Boolean(linkedPaper?.pdf_storage_path || (job.pdf_storage_path && job.pdf_storage_path.startsWith('exam-pdfs/')));

        let classification: SessionRemovalResult['classification'] = 'DRAFT';
        if (job.status === 'extracting' || job.status === 'publishing') {
          classification = 'PROCESSING';
        } else if (job.status === 'failed') {
          classification = 'FAILED';
        } else if (isPublished && hasPdf) {
          classification = 'PUBLISHED_WITH_PDF';
        } else if (isPublished) {
          classification = 'PUBLISHED';
        } else {
          classification = 'SOURCE_ONLY';
        }

        // 5. Calculate removable storage paths with strict ownership checks
        const bucket = job.storage_bucket || 'documents';
        const pathsToDelete: string[] = [];

        if (job.pdf_storage_path && job.pdf_storage_path.trim() !== '') {
          const path = job.pdf_storage_path.trim();

          // Rule A: NEVER delete solved PDF booklets (starts with exam-pdfs/ or matches official paper's pdf_storage_path)
          const isOfficialSolvedPdf = (linkedPaper && linkedPaper.pdf_storage_path === path) || path.startsWith('exam-pdfs/');

          // Rule B: NEVER delete question or explanation images
          const isImageFile = path.startsWith('pyq_images/') || path.startsWith('question-images/') || path.includes('/images/');

          // Rule C: Only delete raw ingestion files (pyq_raw_pdfs, pyq_imports, or non-official raw docs)
          const isSourceAsset = (path.startsWith('pyq_raw_pdfs/') || path.startsWith('pyq_imports/') || !isOfficialSolvedPdf) && !isImageFile && !isOfficialSolvedPdf;

          if (isSourceAsset) {
            pathsToDelete.push(path);
          } else {
            console.log(`[RemoveSource] Preserving protected storage asset "${path}" for job ${job.id}`);
          }
        }

        // Delete removable source files from storage
        if (pathsToDelete.length > 0) {
          try {
            const { error: storageErr } = await supabase.storage.from(bucket).remove(pathsToDelete);
            if (storageErr) {
              console.warn(`[RemoveSource] Storage cleanup warning for job ${job.id}:`, storageErr.message);
            } else {
              totalStorageRemovedCount += pathsToDelete.length;
              console.log(`[RemoveSource] Successfully removed source files for job ${job.id}:`, pathsToDelete);
            }
          } catch (storageEx: any) {
            console.warn(`[RemoveSource] Storage exception for job ${job.id}:`, storageEx.message);
          }
        }

        // 6. Update DB record safely and set is_source_removed flag
        const now = new Date().toISOString();
        if (isPublished) {
          // Preserve published paper and questions!
          // Clear source document text and mark source removed on the job record
          await supabase
            .from('pyq_processing_jobs')
            .update({
              raw_extracted_text: null,
              pdf_storage_path: linkedPaper?.pdf_storage_path || '',
              error_message: 'Source document removed. Published paper and questions preserved.',
              is_source_removed: true,
              source_removed_at: now,
              updated_at: now,
            })
            .eq('id', job.id);
        } else {
          // For unpublished drafts or failed jobs, mark source removed and clear payload
          await supabase
            .from('pyq_processing_jobs')
            .update({
              raw_extracted_text: null,
              pdf_storage_path: '',
              error_message: 'Draft source document removed.',
              is_source_removed: true,
              source_removed_at: now,
              updated_at: now,
            })
            .eq('id', job.id);
        }

        results.push({
          jobId: job.id,
          filename: job.pdf_filename,
          success: true,
          classification,
          isPublished,
          storageFilesRemoved: pathsToDelete,
          preservedPaper: linkedPaper
            ? {
                id: linkedPaper.id,
                slug: linkedPaper.slug,
                title: linkedPaper.title,
                totalQuestions: linkedPaper.total_questions,
                pdfAttached: Boolean(linkedPaper.pdf_storage_path),
                pdfStoragePath: linkedPaper.pdf_storage_path,
              }
            : null,
        });
      } catch (perJobErr: any) {
        console.error(`[RemoveSource] Error processing job ${job.id}:`, perJobErr);
        results.push({
          jobId: job.id,
          filename: job.pdf_filename,
          success: false,
          classification: 'DRAFT',
          isPublished: false,
          storageFilesRemoved: [],
          error: perJobErr.message || 'Error processing session removal',
        });
      }
    }

    // 7. Structured Audit Trail Log
    console.log('[AuditTrail:PYQSourceRemoval]', JSON.stringify({
      adminUserId: userId || 'admin',
      adminEmail: 'admin@taiyaribook.com',
      timestamp: new Date().toISOString(),
      requestedJobIds: jobIds,
      processedCount: results.length,
      successfulCount: results.filter((r) => r.success).length,
      storageFilesRemovedCount: totalStorageRemovedCount,
    }));

    return NextResponse.json(
      {
        success: true,
        message: `Successfully processed source removal for ${results.length} session(s).`,
        totalRequested: jobIds.length,
        totalProcessed: results.length,
        totalStorageFilesRemoved: totalStorageRemovedCount,
        results,
      },
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[RemoveSource] Unexpected error:', err);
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
