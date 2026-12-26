import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { refreshPyqPages } from '@/lib/pyq/pageCache';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { ExtractedQuestionData } from '@/lib/pyq/types';
import { validatePyqQuestions } from '@/lib/pyq/pyqValidator';
import { questionsWithoutAnswer } from '@/lib/pyq/guessedAnswer';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { loadExamTaxonomyNodes, resolveQuestionTaxonomyFromNodes, resolveStageIdFromText } from '@/lib/pyq/taxonomyResolver';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  let currentJobId: string | undefined;

  try {
    const { authorized } = await verifyAdminRequest({ permission: 'manage_content', request: req });
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabase = getPyqServerSupabase();

    const {
      jobId,
      questions: reviewedQuestions,
      allowForcePublish = false,
      confirmReplacements = false,
    } = await req.json().catch(() => ({}));
    currentJobId = jobId;

    if (!jobId || !Array.isArray(reviewedQuestions) || reviewedQuestions.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Valid jobId and questions array are required', code: 'INVALID_INPUT' },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // A question without a known answer never goes live, not even with an override
    const unanswered = questionsWithoutAnswer(reviewedQuestions);
    if (unanswered.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `${unanswered.length} question(s) have no answer yet: Q${unanswered.slice(0, 20).join(', Q')}${unanswered.length > 20 ? '...' : ''}. Set the correct option, then publish.`,
          code: 'MISSING_ANSWERS',
        },
        { status: 422, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Run Pre-Publish Validation
    const validationResult = validatePyqQuestions(reviewedQuestions);
    const criticalErrors = validationResult.issues.filter((iss) => iss.severity === 'error');

    if (criticalErrors.length > 0 && !allowForcePublish) {
      return NextResponse.json(
        {
          success: false,
          error: `Publishing blocked: ${criticalErrors.length} critical errors detected (e.g. missing options or answers). Please fix issues in Admin Review Studio or confirm override.`,
          code: 'VALIDATION_FAILED',
          validationReport: validationResult,
        },
        { status: 422, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 1. Fetch job record with explicit projection
    const { data: job, error: jobErr } = await supabase
      .from('pyq_processing_jobs')
      .select('id, exam_id, year, tier, shift, exam_date, pdf_storage_path, storage_bucket, status, exam:exams(name, slug)')
      .eq('id', jobId)
      .single();

    if (jobErr || !job) {
      return NextResponse.json(
        { success: false, error: 'Processing job not found.', code: 'NOT_FOUND' },
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (job.status === 'publishing') {
      return NextResponse.json(
        { success: false, error: 'Publish is already in progress for this job. Please wait for completion.', code: 'PUBLISH_IN_PROGRESS' },
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      );
    }


    const examObj: any = Array.isArray(job.exam) ? job.exam[0] : job.exam;
    const examSlug = examObj?.slug || 'exam';
    const examName = examObj?.name || 'Competitive Exam';
    const shiftSlug = (job.shift || 'shift-1').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const tierSlug = (job.tier || 'tier-1').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const dateSlug = (job.exam_date || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const paperSlug = `${examSlug}-pyq-${job.year}-${tierSlug}-${shiftSlug}${dateSlug ? `-${dateSlug}` : ''}`;
    const paperTitle = `${examName} ${job.year} ${job.tier} (${job.shift}) Solved Paper`;

    // Acquire lock on job
    await supabase
      .from('pyq_processing_jobs')
      .update({
        status: 'publishing',
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId);

    const examTaxonomyNodes = await loadExamTaxonomyNodes(supabase, job.exam_id);
    const resolvedPaperStageId = resolveStageIdFromText(examTaxonomyNodes.stages, job.tier);

    // 2. Insert or Update PYQ Paper in pyq_papers table
    const { data: pyqPaper, error: paperErr } = await supabase
      .from('pyq_papers')
      .upsert(
        {
          exam_id: job.exam_id,
          exam_stage_id: resolvedPaperStageId,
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
          job_id: job.id,
          is_archived: false,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'slug' }
      )
      .select('id, title, slug, admin_code, status')
      .single();

    if (paperErr) {
      await supabase
        .from('pyq_processing_jobs')
        .update({
          status: 'failed',
          error_message: `Paper Creation Failed: ${paperErr.message}`,
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId);
      return NextResponse.json({ error: `Paper Creation Failed: ${paperErr.message}` }, { status: 500 });
    }

    // 3. SAFE POSITIONAL RECONCILIATION
    // Fetch all existing questions currently linked to this paper
    const { data: existingQuestions, error: fetchErr } = await supabase
      .from('questions')
      .select('id, question_number, admin_code, question_text, explanation')
      .eq('pyq_paper_id', pyqPaper.id);

    if (fetchErr) {
      await supabase
        .from('pyq_processing_jobs')
        .update({
          status: 'failed',
          error_message: `Failed to fetch existing paper questions: ${fetchErr.message}`,
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId);
      return NextResponse.json({ error: `Failed to fetch existing paper questions: ${fetchErr.message}` }, { status: 500 });
    }

    const existingMap = new Map<number, any>();
    existingQuestions?.forEach((eq) => {
      if (typeof eq.question_number === 'number') {
        existingMap.set(eq.question_number, eq);
      }
    });

    // Helper: Normalized word overlap similarity (supporting signal only)
    const computeWordOverlap = (a: string, b: string): number => {
      const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();
      const wordsA = new Set(clean(a).split(/\s+/).filter(Boolean));
      const wordsB = new Set(clean(b).split(/\s+/).filter(Boolean));
      if (wordsA.size === 0 || wordsB.size === 0) return 0;
      let matches = 0;
      for (const w of wordsA) if (wordsB.has(w)) matches++;
      const union = new Set([...wordsA, ...wordsB]).size;
      return union === 0 ? 0 : matches / union;
    };

    // Pre-flight check: Identify any questions that are potentially completely replaced
    const flaggedReplacements: any[] = [];
    for (const q of reviewedQuestions as ExtractedQuestionData[]) {
      const qNum = q.question_number;
      const existing = existingMap.get(qNum);
      if (existing) {
        const sim = computeWordOverlap(existing.question_text || '', q.question_text || '');
        if (sim < 0.60) {
          flaggedReplacements.push({
            question_number: qNum,
            existing_text: existing.question_text,
            incoming_text: q.question_text,
            similarity_score: Math.round(sim * 100),
          });
        }
      }
    }

    // If potentially replaced questions exist and admin hasn't confirmed, pause and require explicit review
    if (flaggedReplacements.length > 0 && !confirmReplacements && !allowForcePublish) {
      await supabase
        .from('pyq_processing_jobs')
        .update({
          status: 'in_review',
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId);
      return NextResponse.json(
        {
          requiresConfirmation: true,
          error: `Re-publish review required: ${flaggedReplacements.length} question(s) appear to be completely replaced. Confirming will archive the old question(s) with their historical student attempts and generate new A-codes for the replacements.`,
          flaggedReplacements,
        },
        { status: 409 }
      );
    }

    let updatedCount = 0;
    let insertedCount = 0;
    let replacedCount = 0;
    const incomingNumbers = new Set<number>();

    // Execute Reconciliation
    for (const q of reviewedQuestions as (ExtractedQuestionData & { question_text_hi?: string; explanation_hi?: string; options_hi?: Record<string, string> })[]) {
      const qNum = q.question_number;
      incomingNumbers.add(qNum);
      const existing = existingMap.get(qNum);

      const isFlagged = flaggedReplacements.some((f) => f.question_number === qNum);
      const resolvedTax = resolveQuestionTaxonomyFromNodes(
        {
          tier: q.tier,
          stage: q.stage,
          section: q.section,
          subject: q.subject,
          topic: q.topic,
          subtopic: q.subtopic,
          question_text: q.question_text,
        },
        examTaxonomyNodes,
        job.tier
      );

      if (existing && (!isFlagged || (!confirmReplacements && !allowForcePublish))) {
        // CASE A: Same Question / Minor Correction
        // Preserve existing UUID, preserve A-Code, preserve attempts and bookmarks
        await supabase
          .from('questions')
          .update({
            question_text: q.question_text,
            question_text_hi: q.question_text_hi || null,
            explanation: q.explanation || '',
            explanation_hi: q.explanation_hi || null,
            correct_option: q.correct_option,
            difficulty: q.difficulty || null,
            exam_id: job.exam_id,
            section_id: resolvedTax.sectionId,
            exam_topic_id: resolvedTax.examTopicId,
            year: job.year,
            shift: job.shift,
            is_pyq: true,
            origin_type: 'pyq',
            source_page: q.source_page || 1,
            ai_confidence: q.confidence || 1.0,
            question_image: q.question_image || null,
            explanation_image_path: q.explanation_image || q.explanation_image_path || null,
            status: 'published',
            job_id: job.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);

        if (q.options) {
          for (const [optKey, optVal] of Object.entries(q.options)) {
            const optValHi = q.options_hi ? q.options_hi[optKey] : null;
            const optImg = q.option_images ? q.option_images[optKey] || null : null;
            await supabase.from('question_options').upsert(
              {
                question_id: existing.id,
                option_key: optKey,
                option_text: optVal,
                option_text_hi: optValHi || null,
                option_image: optImg,
              },
              { onConflict: 'question_id, option_key' }
            );
          }
        }
        updatedCount++;
      } else if (existing && isFlagged && (confirmReplacements || allowForcePublish)) {
        // CASE B: Explicitly Approved Replacement
        // 1. Preserve old question record and historical attempts by archiving and detaching
        await supabase
          .from('questions')
          .update({
            status: 'archived',
            pyq_paper_id: null,
            source: `Replaced in ${pyqPaper.slug} Q#${qNum} during re-ingestion`,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);

        // 2. Insert new question record (trigger unconditionally assigns brand new A-code)
        const { data: newQ, error: newQErr } = await supabase
          .from('questions')
          .insert({
            pyq_paper_id: pyqPaper.id,
            question_number: qNum,
            question_text: q.question_text,
            question_text_hi: q.question_text_hi || null,
            explanation: q.explanation || '',
            explanation_hi: q.explanation_hi || null,
            correct_option: q.correct_option,
            difficulty: q.difficulty || null,
            exam_id: job.exam_id,
            section_id: resolvedTax.sectionId,
            exam_topic_id: resolvedTax.examTopicId,
            year: job.year,
            shift: job.shift,
            is_pyq: true,
            origin_type: 'pyq',
            source_page: q.source_page || 1,
            ai_confidence: q.confidence || 1.0,
            question_image: q.question_image || null,
            explanation_image_path: q.explanation_image || q.explanation_image_path || null,
            status: 'published',
            job_id: job.id,
          })
          .select('id, admin_code')
          .single();

        if (newQ && q.options) {
          const optionRows = Object.entries(q.options).map(([optKey, optVal]) => ({
            question_id: newQ.id,
            option_key: optKey,
            option_text: optVal,
            option_text_hi: q.options_hi ? q.options_hi[optKey] || null : null,
            option_image: q.option_images ? q.option_images[optKey] || null : null,
          }));
          await supabase.from('question_options').insert(optionRows);
        }
        replacedCount++;
      } else {
        // CASE C: New Question Number (Fresh insert)
        const { data: newQ, error: newQErr } = await supabase
          .from('questions')
          .insert({
            pyq_paper_id: pyqPaper.id,
            question_number: qNum,
            question_text: q.question_text,
            question_text_hi: q.question_text_hi || null,
            explanation: q.explanation || '',
            explanation_hi: q.explanation_hi || null,
            correct_option: q.correct_option,
            difficulty: q.difficulty || null,
            exam_id: job.exam_id,
            section_id: resolvedTax.sectionId,
            exam_topic_id: resolvedTax.examTopicId,
            year: job.year,
            shift: job.shift,
            is_pyq: true,
            origin_type: 'pyq',
            source_page: q.source_page || 1,
            ai_confidence: q.confidence || 1.0,
            question_image: q.question_image || null,
            explanation_image_path: q.explanation_image || q.explanation_image_path || null,
            status: 'published',
            job_id: job.id,
          })
          .select('id, admin_code')
          .single();

        if (newQ && q.options) {
          const optionRows = Object.entries(q.options).map(([optKey, optVal]) => ({
            question_id: newQ.id,
            option_key: optKey,
            option_text: optVal,
            option_text_hi: q.options_hi ? q.options_hi[optKey] || null : null,
            option_image: q.option_images ? q.option_images[optKey] || null : null,
          }));
          await supabase.from('question_options').insert(optionRows);
        }
        insertedCount++;
      }
    }

    // Disappeared questions protection: If a question was previously linked but is now missing,
    // detach and archive rather than delete to preserve historical student data
    for (const [qNum, eq] of existingMap.entries()) {
      if (!incomingNumbers.has(qNum)) {
        await supabase
          .from('questions')
          .update({
            status: 'archived',
            pyq_paper_id: null,
            source: `Detached from paper ${pyqPaper.slug} during re-ingestion`,
            updated_at: new Date().toISOString(),
          })
          .eq('id', eq.id);
      }
    }

    // 5. Mark job as published and link pyq_paper_id
    await supabase
      .from('pyq_processing_jobs')
      .update({
        status: 'published',
        structured_questions: reviewedQuestions,
        pyq_paper_id: pyqPaper.id,
        is_archived: false,
        error_message: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId);

    // 6. Publication Verification (Part 9): Confirm live visibility
    const { data: verifyPaper } = await supabase
      .from('pyq_papers')
      .select('id, title, slug, status, total_questions')
      .eq('id', pyqPaper.id)
      .eq('status', 'published')
      .maybeSingle();

    const { count: liveQuestionsCount } = await supabase
      .from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('pyq_paper_id', pyqPaper.id)
      .eq('status', 'published');

    const verifiedLive = Boolean(verifyPaper && liveQuestionsCount && liveQuestionsCount > 0);
    const liveUrl = `/pyqs/${paperSlug}`;

    revalidatePath('/');
    refreshPyqPages();
    revalidatePath('/pyqs/practice');
    revalidatePath(liveUrl);
    revalidatePath(`/exams/${examSlug}`);

    return NextResponse.json({
      success: true,
      paperId: pyqPaper.id,
      paperSlug,
      liveUrl,
      verifiedLive,
      liveQuestionsCount: liveQuestionsCount || 0,
      updatedQuestions: updatedCount,
      insertedQuestions: insertedCount,
      replacedQuestions: replacedCount,
      message: `Successfully published ${paperTitle}: ${updatedCount + insertedCount} question(s) live and verified at ${liveUrl}.`,
    });
  } catch (err: any) {
    if (currentJobId) {
      try {
        const supabase = getPyqServerSupabase();
        await supabase
          .from('pyq_processing_jobs')
          .update({
            status: 'failed',
            error_message: `Publish failed: ${err.message || 'Unknown error'}`,
            updated_at: new Date().toISOString(),
          })
          .eq('id', currentJobId);
      } catch {
        // Suppress secondary reporting errors
      }
    }
    const isMissingKey = err.message?.includes('SUPABASE_SERVICE_ROLE_KEY');
    return NextResponse.json(
      {
        success: false,
        error: isMissingKey
          ? 'Server configuration error: Service role credentials required.'
          : 'An unexpected internal error occurred while publishing the paper.',
        code: isMissingKey ? 'MISSING_SERVICE_ROLE_KEY' : 'PUBLISH_FAILED',
      },
      {
        status: isMissingKey ? 503 : 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
