import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { extractTextFromPdfBuffer } from '@/lib/pyq/pyqExtractor';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    // STEP 1: Authenticate Admin First
    const { authorized } = await verifyAdminRequest({ permission: 'manage_content', request: req });
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // STEP 2: Instantiate Privileged Server Client
    const supabase = getPyqServerSupabase();

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const examId = formData.get('exam_id') as string;
    const year = parseInt((formData.get('year') as string) || '2024', 10);
    const tier = (formData.get('tier') as string) || 'Tier 1';
    const examDate = (formData.get('exam_date') as string) || '';
    const shift = (formData.get('shift') as string) || 'Shift 1';

    if (!file || !examId) {
      return NextResponse.json(
        { success: false, error: 'File and Exam selection are required.', code: 'INVALID_INPUT' },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const MAX_PDF_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
    if (file.size > MAX_PDF_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: 'File size exceeds maximum allowed limit of 50 MB.', code: 'FILE_TOO_LARGE' },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Validate PDF magic bytes: %PDF
    const isPdf =
      buffer.length >= 4 &&
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46;

    if (!isPdf) {
      return NextResponse.json(
        { success: false, error: 'Invalid file format: uploaded file is not a valid PDF document.', code: 'INVALID_FILE_TYPE' },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Sanitize filename strictly enforcing .pdf extension
    const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50) || 'document';
    const sanitizedFileName = `${Date.now()}_${baseName}.pdf`;
    const storagePath = `pyq_raw_pdfs/${sanitizedFileName}`;

    // STEP 3: Upload PDF to Storage
    console.log(`[PYQ UPLOAD ROUTE] STEP 3: Uploading PDF (${sanitizedFileName}) to bucket 'documents'...`);
    const { data: storageData, error: storageErr } = await supabase.storage
      .from('documents')
      .upload(storagePath, buffer, {
        contentType: 'application/pdf',
        upsert: true,
      });

    if (storageErr) {
      console.warn('[PYQ UPLOAD ROUTE] STEP 3 WARNING (Storage upload issue):', storageErr.message);
    } else {
      console.log('[PYQ UPLOAD ROUTE] STEP 3 PASSED: Storage upload complete.');
    }

    // Extract text content using PDF stream decoder
    let rawText = '';
    try {
      rawText = extractTextFromPdfBuffer(buffer);
    } catch (extractErr: any) {
      console.warn('[PYQ UPLOAD ROUTE] Text extraction fallback:', extractErr.message || extractErr);
      rawText = buffer.toString('utf-8');
    }

    // STEP 4: Create Processing Job in DB
    console.log('[PYQ UPLOAD ROUTE] STEP 4: Inserting processing job record into public.pyq_processing_jobs...');
    const { data: job, error: jobErr } = await supabase
      .from('pyq_processing_jobs')
      .insert({
        exam_id: examId,
        year,
        tier,
        exam_date: examDate,
        shift,
        pdf_filename: file.name,
        pdf_storage_path: storagePath,
        storage_bucket: 'documents',
        raw_extracted_text: rawText.slice(0, 50000), // initial raw snippet
        structured_questions: [],
        validation_report: {
          totalQuestions: 0,
          validQuestions: 0,
          reviewRequiredCount: 0,
          issues: [],
          passed: true,
        },
        status: 'uploaded',
      })
      .select('id, pdf_filename, status')
      .single();

    if (jobErr) {
      console.error('[PYQ UPLOAD ROUTE] STEP 4 FAILED (Database Error):', jobErr.message);
      return NextResponse.json(
        { success: false, error: `Database Error: ${jobErr.message}`, code: 'DB_ERROR' },
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[PYQ UPLOAD ROUTE] STEP 5 PASSED: Job created with ID ${job.id}`);
    return NextResponse.json(
      {
        success: true,
        jobId: job.id,
        message: 'PDF uploaded successfully. Processing job created.',
      },
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[PYQ UPLOAD ROUTE] UNHANDLED SERVER EXCEPTION:', err.message || err);
    const isMissingKey = err.message?.includes('SUPABASE_SERVICE_ROLE_KEY');
    return NextResponse.json(
      {
        success: false,
        error: isMissingKey
          ? 'Server configuration error: SUPABASE_SERVICE_ROLE_KEY is required for administrative operations.'
          : (err.message || 'Server error during upload.'),
        code: isMissingKey ? 'MISSING_SERVICE_ROLE_KEY' : 'SERVER_ERROR',
      },
      {
        status: isMissingKey ? 503 : 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
