import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { ExtractedQuestionData } from '@/lib/pyq/types';
import { validatePyqQuestions } from '@/lib/pyq/pyqValidator';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const supabase = getPyqServerSupabase();

  try {
    const { authorized } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required.' }, { status: 403 });
    }

    const { jobId, questions: reviewedQuestions, allowForcePublish = false } = await req.json();

    if (!jobId || !Array.isArray(reviewedQuestions) || reviewedQuestions.length === 0) {
      return NextResponse.json({ error: 'Valid jobId and questions array are required' }, { status: 400 });
    }

    // Run Pre-Publish Validation
    const validationResult = validatePyqQuestions(reviewedQuestions);
    const criticalErrors = validationResult.issues.filter((iss) => iss.severity === 'error');

    if (criticalErrors.length > 0 && !allowForcePublish) {
      return NextResponse.json(
        {
          error: `Publishing blocked: ${criticalErrors.length} critical errors detected (e.g. missing options or answers). Please fix issues in Admin Review Studio or confirm override.`,
          validationReport: validationResult,
        },
        { status: 422 }
      );
    }

    // 1. Fetch job record
    const { data: job, error: jobErr } = await supabase
      .from('pyq_processing_jobs')
      .select('*, exam:exams(name, slug)')
      .eq('id', jobId)
      .single();

    if (jobErr || !job) {
      return NextResponse.json({ error: 'Processing job not found.' }, { status: 404 });
    }

    const examSlug = job.exam?.slug || 'exam';
    const examName = job.exam?.name || 'Competitive Exam';
    const shiftSlug = (job.shift || 'shift-1').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const tierSlug = (job.tier || 'tier-1').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const dateSlug = (job.exam_date || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const paperSlug = `${examSlug}-pyq-${job.year}-${tierSlug}-${shiftSlug}${dateSlug ? `-${dateSlug}` : ''}`;
    const paperTitle = `${examName} ${job.year} ${job.tier} (${job.shift}) Solved Paper`;

    // 2. Insert or Update PYQ Paper in pyq_papers table
    const { data: pyqPaper, error: paperErr } = await supabase
      .from('pyq_papers')
      .upsert(
        {
          exam_id: job.exam_id,
          title: paperTitle,
          slug: paperSlug,
          year: job.year,
          shift: job.shift || 'Shift 1',
          tier: job.tier || 'Tier 1',
          exam_date: job.exam_date || '',
          pdf_storage_path: job.pdf_storage_path,
          storage_bucket: job.storage_bucket,
          total_questions: reviewedQuestions.length,
          has_answer_key: true,
          status: 'published',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'slug' }
      )
      .select('*')
      .single();

    if (paperErr) {
      return NextResponse.json({ error: `Paper Creation Failed: ${paperErr.message}` }, { status: 500 });
    }

    // 3. Clear existing questions if re-publishing to ensure idempotency and prevent duplicate records
    await supabase.from('questions').delete().eq('pyq_paper_id', pyqPaper.id);

    // 4. Batch Insert Questions and Options
    let insertedCount = 0;
    for (const q of reviewedQuestions as ExtractedQuestionData[]) {
      // Insert Question
      const { data: qRecord, error: qErr } = await supabase
        .from('questions')
        .insert({
          question_text: q.question_text,
          explanation: q.explanation || 'Official verified solution.',
          correct_option: q.correct_option || 'A',
          difficulty: q.difficulty || 'medium',
          exam_id: job.exam_id,
          year: job.year,
          shift: job.shift,
          is_pyq: true,
          pyq_paper_id: pyqPaper.id,
          question_number: q.question_number,
          source_page: q.source_page || 1,
          ai_confidence: q.confidence || 1.0,
          requires_review: false,
          status: 'published',
        })
        .select('*')
        .single();

      if (!qErr && qRecord && q.options) {
        insertedCount++;
        // Insert Question Options
        const optionRows = Object.entries(q.options).map(([key, val]) => ({
          question_id: qRecord.id,
          option_key: key as 'A' | 'B' | 'C' | 'D' | 'E',
          option_text: val,
        }));

        await supabase.from('question_options').insert(optionRows);
      }
    }

    // 5. Mark job as published
    await supabase
      .from('pyq_processing_jobs')
      .update({
        status: 'published',
        structured_questions: reviewedQuestions,
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId);

    return NextResponse.json({
      success: true,
      paperId: pyqPaper.id,
      paperSlug,
      insertedQuestions: insertedCount,
      message: `Successfully published ${insertedCount} questions to ${paperTitle}!`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Publish Failed' }, { status: 500 });
  }
}
