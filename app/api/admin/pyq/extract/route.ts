import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { structurePyqContent } from '@/lib/pyq/pyqAiStructurer';
import { validatePyqQuestions } from '@/lib/pyq/pyqValidator';
import { processRawPdfText } from '@/lib/pyq/pyqExtractor';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const supabase = getPyqServerSupabase();

  try {
    const { authorized } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required.' }, { status: 403 });
    }

    const { jobId, rawText: adminRawText } = await req.json();

    if (!jobId) {
      return NextResponse.json({ error: 'jobId is required' }, { status: 400 });
    }

    // 1. Fetch job record
    const { data: job, error: jobErr } = await supabase
      .from('pyq_processing_jobs')
      .select('*, exam:exams(name)')
      .eq('id', jobId)
      .single();

    if (jobErr || !job) {
      return NextResponse.json({ error: 'Job not found.' }, { status: 404 });
    }

    // Lifecycle Step 1: Update status to 'extracting'
    await supabase.from('pyq_processing_jobs').update({ 
      status: 'extracting',
      updated_at: new Date().toISOString(),
    }).eq('id', jobId);

    const examName = job.exam?.name || 'Competitive Exam';
    const textToProcess = adminRawText || job.raw_extracted_text || '';

    // Diagnostics
    const pages = processRawPdfText(textToProcess);
    const totalChars = textToProcess.length;
    const isImageOnly = totalChars < 50 && pages.length <= 1;

    console.log(`[PYQ EXTRACTION DIAGNOSTICS] Job: ${jobId}`);
    console.log(`[PYQ EXTRACTION DIAGNOSTICS] Total Extracted Characters: ${totalChars}`);
    console.log(`[PYQ EXTRACTION DIAGNOSTICS] Pages Parsed: ${pages.length}`);

    // HARD SAFETY CHECK: If text is empty or image-only/scanned
    if (isImageOnly || totalChars === 0) {
      console.warn('[PYQ EXTRACTION SAFETY] PDF appears to be image-only / scanned. No text streams available.');
      const ocrMessage = 'PDF text extraction returned no usable text. The uploaded document appears to be a scanned or image-based PDF. OCR (Optical Character Recognition) is required to extract questions from image pages.';
      
      await supabase.from('pyq_processing_jobs').update({
        status: 'ocr_required',
        error_message: ocrMessage,
        updated_at: new Date().toISOString(),
      }).eq('id', jobId);

      return NextResponse.json({
        success: false,
        jobId,
        status: 'ocr_required',
        totalQuestions: 0,
        error: ocrMessage,
        ocrRequired: true,
      }, { status: 422 });
    }

    // Lifecycle Step 2: Update status to 'structuring'
    await supabase.from('pyq_processing_jobs').update({ 
      status: 'structured',
      updated_at: new Date().toISOString(),
    }).eq('id', jobId);

    // 2. Run AI Structuring & Deterministic Solver
    const structuredQuestions = await structurePyqContent(textToProcess, {
      exam: examName,
      year: job.year,
      tier: job.tier || 'Tier 1',
      date: job.exam_date || '',
      shift: job.shift || 'Shift 1',
    });

    console.log(`[PYQ EXTRACTION DIAGNOSTICS] Candidate Questions Detected: ${structuredQuestions.length}`);

    // HARD SAFETY CHECK: If question parser found 0 candidate questions
    if (structuredQuestions.length === 0) {
      console.warn('[PYQ EXTRACTION SAFETY] 0 candidate questions detected from extracted text.');
      const failureMessage = 'PDF text was extracted, but 0 candidate questions were detected. Question numbering or format was not recognized. Manual review or OCR may be required.';

      await supabase.from('pyq_processing_jobs').update({
        status: 'failed',
        error_message: failureMessage,
        updated_at: new Date().toISOString(),
      }).eq('id', jobId);

      return NextResponse.json({
        success: false,
        jobId,
        status: 'failed',
        totalQuestions: 0,
        error: failureMessage,
      }, { status: 422 });
    }

    // Lifecycle Step 3: Run Validation Pipeline
    await supabase.from('pyq_processing_jobs').update({ 
      status: 'validating',
      updated_at: new Date().toISOString(),
    }).eq('id', jobId);

    const validationReport = validatePyqQuestions(structuredQuestions);

    // Lifecycle Step 4: Complete extraction and transition to 'in_review'
    const newStatus = 'in_review';
    const { error: updateErr } = await supabase
      .from('pyq_processing_jobs')
      .update({
        structured_questions: structuredQuestions,
        validation_report: validationReport,
        status: newStatus,
        error_message: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId);

    if (updateErr) {
      return NextResponse.json({ error: `Update Failed: ${updateErr.message}` }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      jobId,
      status: newStatus,
      totalQuestions: structuredQuestions.length,
      validationReport,
      structuredQuestions,
    });
  } catch (err: any) {
    console.error('[PYQ EXTRACTION ERROR]:', err.message || err);
    return NextResponse.json({ error: err.message || 'Error during extraction' }, { status: 500 });
  }
}
