import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { ContentStatus } from '@/lib/types';
import { isInventedAnswer } from '@/lib/pyq/guessedAnswer';
import { paperPdfKinds } from '@/lib/pyq/paperPdfs';
import { publishDraftQuestions } from '@/lib/questions/questionContainers';

export const dynamic = 'force-dynamic';

interface BulkActionRequest {
  action: 'approve' | 'publish' | 'approve_and_publish' | 'request_changes' | 'unpublish' | 'archive';
  contentType?: 'questions' | 'current_affairs' | 'study_materials' | 'mock_tests' | 'practice_sets' | 'live_forms';
  itemIds?: string[];
  jobId?: string;
  paperId?: string;
  feedback?: string;
}

interface VerificationResult {
  verified: boolean;
  paperId?: string;
  paperSlug?: string;
  liveUrl?: string;
  dbQuestionCount?: number;
  expectedQuestionCount?: number;
  studentVisible?: boolean;
  error?: string;
}

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate and Authorize Admin
    const { authorized, userId } = await verifyAdminRequest({ permission: 'manage_content', request: req });
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = (await req.json().catch(() => ({}))) as BulkActionRequest;
    const { action, contentType = 'questions', itemIds = [], jobId, paperId, feedback } = body;

    if (!action) {
      return NextResponse.json(
        { success: false, error: 'Action is required.', code: 'INVALID_INPUT' },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'request_changes' && (!feedback || !feedback.trim())) {
      return NextResponse.json(
        { success: false, error: 'Feedback is required when requesting changes.', code: 'FEEDBACK_REQUIRED' },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabase = getPyqServerSupabase();
    const now = new Date().toISOString();

    // =========================================================================
    // CASE 1: SESSION-LEVEL ACTION (TARGETING EXACT JOB OR PAPER)
    // =========================================================================
    if (jobId || paperId) {
      // 1. Resolve exact paper and job records
      let resolvedPaper: any = null;
      let resolvedJob: any = null;

      if (paperId) {
        const { data: p } = await supabase
          .from('pyq_papers')
          .select('id, title, slug, exam_id, year, shift, tier, total_questions, status, pdf_storage_path, question_pdf_path, question_pdf_path_hi, job_id, exam:exams(slug, name)')
          .eq('id', paperId)
          .maybeSingle();
        resolvedPaper = p;
        if (p?.job_id) {
          const { data: j } = await supabase
            .from('pyq_processing_jobs')
            .select('*')
            .eq('id', p.job_id)
            .maybeSingle();
          resolvedJob = j;
        }
      }

      if (jobId && !resolvedPaper) {
        const { data: j } = await supabase
          .from('pyq_processing_jobs')
          .select('*')
          .eq('id', jobId)
          .maybeSingle();
        resolvedJob = j;

        if (j?.pyq_paper_id) {
          const { data: p } = await supabase
            .from('pyq_papers')
            .select('id, title, slug, exam_id, year, shift, tier, total_questions, status, pdf_storage_path, question_pdf_path, question_pdf_path_hi, job_id, exam:exams(slug, name)')
            .eq('id', j.pyq_paper_id)
            .maybeSingle();
          resolvedPaper = p;
        } else if (j) {
          // Fallback resolve paper by pdf_storage_path or exam_id+year+tier+shift
          const { data: pList } = await supabase
            .from('pyq_papers')
            .select('id, title, slug, exam_id, year, shift, tier, total_questions, status, pdf_storage_path, question_pdf_path, question_pdf_path_hi, job_id, exam:exams(slug, name)')
            .or(`pdf_storage_path.eq.${j.pdf_storage_path || 'none'},and(exam_id.eq.${j.exam_id},year.eq.${j.year},tier.eq.${j.tier},shift.eq.${j.shift})`)
            .limit(1);
          resolvedPaper = pList && pList.length > 0 ? pList[0] : null;
        }
      }

      if (!resolvedPaper && !resolvedJob) {
        return NextResponse.json(
          { success: false, error: 'Specified PYQ session or paper not found.', code: 'NOT_FOUND' },
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const activePaperId = resolvedPaper?.id;
      const activeJobId = resolvedJob?.id;

      // 2. Fetch all questions linked to this paper or job
      let questionsQuery = supabase
        .from('questions')
        .select('id, question_number, admin_code, status, explanation')
        // An archived question must not come back with its paper
        .neq('status', 'archived');

      if (activePaperId) {
        questionsQuery = questionsQuery.eq('pyq_paper_id', activePaperId);
      } else if (activeJobId) {
        questionsQuery = questionsQuery.eq('job_id', activeJobId);
      }

      const { data: sessionQuestions, error: sqErr } = await questionsQuery;
      if (sqErr) {
        return NextResponse.json(
          { success: false, error: `Error fetching session questions: ${sqErr.message}`, code: 'DB_ERROR' },
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const targetQuestionIds = (sessionQuestions || []).map((q) => q.id);

      // 3. Perform Session Action
      if (action === 'approve') {
        if (targetQuestionIds.length > 0) {
          await supabase
            .from('questions')
            .update({
              status: 'approved',
              reviewed_by: userId,
              reviewed_at: now,
              updated_at: now,
            })
            .in('id', targetQuestionIds);

          // Insert audit reviews
          const reviewLogs = targetQuestionIds.map((qId) => ({
            content_type: 'questions',
            content_id: qId,
            reviewer_id: userId,
            reviewer_email: 'admin',
            action: 'approved',
            comment: 'Bulk session approval',
            created_at: now,
          }));
          await supabase.from('content_reviews').insert(reviewLogs);
        }

        if (activeJobId) {
          await supabase
            .from('pyq_processing_jobs')
            .update({ status: 'in_review', updated_at: now })
            .eq('id', activeJobId);
        }

        return NextResponse.json({
          success: true,
          action: 'approve',
          processedCount: targetQuestionIds.length,
          successCount: targetQuestionIds.length,
          failCount: 0,
          failedItems: [],
          message: `Successfully approved all ${targetQuestionIds.length} questions for ${resolvedPaper?.title || 'PYQ session'}.`,
        });
      }

      if (action === 'publish' || action === 'approve_and_publish') {
        const nextStatus: ContentStatus = 'published';

        if (targetQuestionIds.length === 0 && paperPdfKinds(resolvedPaper || {}).length === 0) {
          return NextResponse.json({ success: false, error: 'This paper is empty. Add a PDF or questions before you publish it.', code: 'NO_QUESTIONS' }, { status: 400 });
        }
        const unchecked = (sessionQuestions || []).filter((q) => isInventedAnswer(q));
        if (unchecked.length > 0) {
          return NextResponse.json(
            { success: false, error: `The old PDF import made up the answer of ${unchecked.length === 1 ? 'a question' : `${unchecked.length} questions`} in this paper. Correct it first: ${unchecked.slice(0, 10).map((q) => q.admin_code).join(', ')}`, code: 'ANSWERS_TO_CHECK' },
            { status: 400 }
          );
        }

        // Update questions
        if (targetQuestionIds.length > 0) {
          const { error: publishErr } = await supabase
            .from('questions')
            .update({
              status: nextStatus,
              reviewed_by: userId,
              reviewed_at: now,
              published_by: userId,
              published_at: now,
              updated_at: now,
            })
            .in('id', targetQuestionIds);
          if (publishErr) throw publishErr;

          // Log reviews
          const reviewLogs = targetQuestionIds.map((qId) => ({
            content_type: 'questions',
            content_id: qId,
            reviewer_id: userId,
            reviewer_email: 'admin',
            action: 'published',
            comment: action === 'approve_and_publish' ? 'Approved & Published entire session' : 'Published session',
            created_at: now,
          }));
          await supabase.from('content_reviews').insert(reviewLogs);
        }

        // Update paper to published
        if (activePaperId) {
          const { error: paperErr } = await supabase
            .from('pyq_papers')
            .update({
              status: 'published',
              total_questions: targetQuestionIds.length,
              updated_at: now,
            })
            .eq('id', activePaperId);
          if (paperErr) throw paperErr;
        }

        // Update job to published
        if (activeJobId) {
          await supabase
            .from('pyq_processing_jobs')
            .update({
              status: 'published',
              updated_at: now,
            })
            .eq('id', activeJobId);
        }

        // =========================================================================
        // PART 9: PUBLICATION VERIFICATION
        // =========================================================================
        let verification: VerificationResult = { verified: false };
        if (resolvedPaper) {
          const { data: studentPaper } = await supabase
            .from('pyq_papers')
            .select(`
              id,
              slug,
              status,
              total_questions,
              questions (id, status)
            `)
            .eq('slug', resolvedPaper.slug)
            .eq('status', 'published')
            .maybeSingle();

          const studentQuestions = (studentPaper?.questions || []).filter((q: any) => q.status === 'published');
          const isStudentVisible = Boolean(studentPaper) && studentQuestions.length === targetQuestionIds.length;

          const liveUrl = `/pyqs/${resolvedPaper.slug}`;
          verification = {
            verified: isStudentVisible,
            paperId: resolvedPaper.id,
            paperSlug: resolvedPaper.slug,
            liveUrl,
            dbQuestionCount: targetQuestionIds.length,
            expectedQuestionCount: resolvedPaper.total_questions || targetQuestionIds.length,
            studentVisible: isStudentVisible,
          };

          if (!isStudentVisible) {
            verification.error = `Publication verification warning: Paper is published in DB but student query returned ${studentQuestions.length}/${targetQuestionIds.length} published questions.`;
          }
        }

        return NextResponse.json({
          success: true,
          action,
          processedCount: targetQuestionIds.length,
          successCount: targetQuestionIds.length,
          failCount: 0,
          failedItems: [],
          verification,
          liveUrl: verification.liveUrl,
          message: `Successfully published ${targetQuestionIds.length} questions for ${resolvedPaper?.title || 'PYQ session'}.`,
        });
      }

      if (action === 'unpublish') {
        // Reversible unpublish: sets paper to draft and questions to approved
        if (activePaperId) {
          await supabase
            .from('pyq_papers')
            .update({
              status: 'draft',
              updated_at: now,
            })
            .eq('id', activePaperId);
        }

        if (targetQuestionIds.length > 0) {
          await supabase
            .from('questions')
            .update({
              status: 'approved',
              updated_at: now,
            })
            .in('id', targetQuestionIds);
        }

        if (activeJobId) {
          await supabase
            .from('pyq_processing_jobs')
            .update({
              status: 'in_review',
              updated_at: now,
            })
            .eq('id', activeJobId);
        }

        // Verify student query no longer returns the paper
        const { data: verifyHidden } = await supabase
          .from('pyq_papers')
          .select('id')
          .eq('id', activePaperId)
          .eq('status', 'published')
          .maybeSingle();

        return NextResponse.json({
          success: true,
          action: 'unpublish',
          paperId: activePaperId,
          unpublished: !verifyHidden,
          processedCount: targetQuestionIds.length,
          message: `Successfully unpublished ${resolvedPaper?.title || 'PYQ session'} from live site. Content and PDF preserved.`,
        });
      }

      if (action === 'archive') {
        // Archive session & paper without deleting student content
        if (activeJobId) {
          await supabase
            .from('pyq_processing_jobs')
            .update({
              is_archived: true,
              archived_at: now,
              updated_at: now,
            })
            .eq('id', activeJobId);
        }

        if (activePaperId) {
          await supabase
            .from('pyq_papers')
            .update({
              is_archived: true,
              archived_at: now,
              updated_at: now,
            })
            .eq('id', activePaperId);
        }

        return NextResponse.json({
          success: true,
          action: 'archive',
          jobId: activeJobId,
          paperId: activePaperId,
          message: 'Session successfully archived.',
        });
      }
    }

    // =========================================================================
    // CASE 2: ITEM-LEVEL BULK ACTION (SPECIFIC ITEM IDS)
    // =========================================================================
    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'itemIds array or jobId/paperId is required.', code: 'INVALID_INPUT' },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const table = contentType;
    let nextStatus: ContentStatus = 'approved';
    if (action === 'approve') nextStatus = 'approved';
    else if (action === 'publish' || action === 'approve_and_publish') nextStatus = 'published';
    else if (action === 'request_changes') nextStatus = 'changes_requested';
    else if (action === 'archive') nextStatus = 'archived';

    const updatePayload: Record<string, any> = {
      status: nextStatus,
      updated_at: now,
    };

    if (action === 'approve' || action === 'approve_and_publish') {
      updatePayload.reviewed_by = userId;
      updatePayload.reviewed_at = now;
    }
    if (action === 'publish' || action === 'approve_and_publish') {
      updatePayload.published_by = userId;
      updatePayload.published_at = now;
    }
    if (action === 'request_changes') {
      updatePayload.reviewed_by = userId;
      updatePayload.reviewed_at = now;
      updatePayload.review_feedback = feedback?.trim() || null;
    }

    const { error: bulkUpdateErr } = await supabase
      .from(table)
      .update(updatePayload)
      .in('id', itemIds);

    if (bulkUpdateErr) {
      return NextResponse.json(
        { success: false, error: `Database error updating ${table}: ${bulkUpdateErr.message}`, code: 'DB_ERROR' },
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (nextStatus === 'published' && (table === 'mock_tests' || table === 'practice_sets')) {
      for (const id of itemIds) {
        await publishDraftQuestions(supabase, table === 'mock_tests' ? 'mock_test' : 'practice_set', id);
      }
    }

    // Insert content_reviews audit log
    const reviewLogs = itemIds.map((id) => ({
      content_type: table,
      content_id: id,
      reviewer_id: userId,
      reviewer_email: 'admin',
      action: nextStatus,
      comment: feedback?.trim() || `Bulk ${action} action`,
      created_at: now,
    }));
    await supabase.from('content_reviews').insert(reviewLogs);

    // Verify resulting state for items
    const { data: updatedRecords } = await supabase
      .from(table)
      .select('id, status')
      .in('id', itemIds);

    const successCount = (updatedRecords || []).filter((r) => r.status === nextStatus).length;
    const failCount = itemIds.length - successCount;
    const failedItems = itemIds.filter((id) => !(updatedRecords || []).some((r) => r.id === id && r.status === nextStatus));

    return NextResponse.json({
      success: true,
      action,
      contentType,
      processedCount: itemIds.length,
      successCount,
      failCount,
      failedItems,
      message: `Successfully transitioned ${successCount} items to ${nextStatus.replace('_', ' ')}.`,
    });
  } catch (err: any) {
    console.error('[BulkAction] Unexpected error:', err);
    const isMissingKey = err.message?.includes('SUPABASE_SERVICE_ROLE_KEY');
    return NextResponse.json(
      {
        success: false,
        error: isMissingKey
          ? 'Server configuration error: Service role credentials required.'
          : 'An unexpected internal error occurred during the bulk operation.',
        code: isMissingKey ? 'MISSING_SERVICE_ROLE_KEY' : 'BULK_ACTION_FAILED',
      },
      { status: isMissingKey ? 503 : 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
