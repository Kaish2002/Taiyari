import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { parseQuestionCode } from '@/lib/questions/questionCode';
import { applyQuestionCheck, isQuestionCheck } from '@/lib/admin/questionChecks';
import { ilikeAny } from '@/lib/questions/searchFilter';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { authorized } = await verifyAdminRequest({ permission: 'manage_questions', request: req });
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { searchParams } = new URL(req.url);
    const check = searchParams.get('check');
    const paperId = searchParams.get('paperId');
    const examId = searchParams.get('examId') || searchParams.get('exam');
    const stageId = searchParams.get('stageId');
    const sectionId = searchParams.get('sectionId');
    const topicId = searchParams.get('topicId');
    const difficulty = searchParams.get('difficulty');
    const status = searchParams.get('status'); // 'all' | 'published' | 'approved' | 'in_review' | 'draft' | 'archived'
    const source = searchParams.get('source'); // 'pyq' | 'manual' | 'mock' | 'practice_set' | 'imported'
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const search = searchParams.get('search')?.trim();
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const pageSize = Math.min(100, Math.max(10, parseInt(searchParams.get('pageSize') || '50', 10)));

    const supabase = getPyqServerSupabase();

    // 1. Base query with exact count
    let query = supabase
      .from('questions')
      .select(`
        id,
        admin_code,
        question_number,
        question_text,
        question_text_hi,
        explanation,
        explanation_hi,
        correct_option,
        difficulty,
        marks,
        negative_marks,
        is_pyq,
        year,
        shift,
        question_type,
        status,
        origin_type,
        source,
        created_at,
        updated_at,
        question_image,
        explanation_image_path,
        exam_id,
        section_id,
        exam_topic_id,
        subject_id,
        topic_id,
        pyq_paper_id,
        options:question_options(id, question_id, option_key, option_text, option_text_hi, option_image),
        exam:exams(id, name, slug),
        section:exam_sections(id, name, slug, stage_id, stage:exam_stages(id, name, code)),
        exam_topic:exam_topics(id, name, slug),
        subject:subjects(id, name, slug),
        topic:topics(id, name, slug)
      `, { count: 'exact' });

    // 2. What needs an admin, one paper, one exam
    if (isQuestionCheck(check)) query = applyQuestionCheck(query, check);
    if (paperId) query = query.eq('pyq_paper_id', paperId);
    if (examId) {
      let resolvedExamId = examId;
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(examId)) {
        const { data: ex } = await supabase.from('exams').select('id').or(`slug.eq.${examId},short_code.eq.${examId}`).limit(1).maybeSingle();
        if (ex) resolvedExamId = ex.id;
      }
      query = query.eq('exam_id', resolvedExamId);

      if (!sectionId && stageId && stageId !== 'all') {
        // Find sections belonging to this stage
        const { data: stageSections } = await supabase
          .from('exam_sections')
          .select('id')
          .eq('stage_id', stageId);
        const stageSecIds = (stageSections || []).map((s) => s.id);
        if (stageSecIds.length > 0) {
          query = query.in('section_id', stageSecIds);
        }
      }

    }

    if (sectionId && sectionId !== 'all') {
      query = query.eq('section_id', sectionId);
    }
    if (topicId && topicId !== 'all') {
      // A topic includes its subtopics
      const { data: subtopics, error: subErr } = await supabase
        .from('exam_topics')
        .select('id')
        .eq('parent_topic_id', topicId);
      if (subErr) throw subErr;
      query = query.in('exam_topic_id', [topicId, ...(subtopics || []).map((t) => t.id)]);
    }

    // 3. Status filter
    if (status && status !== 'all') {
      query = query.eq('status', status);
    } else if (!status || status === 'all') {
      // Exclude archived by default unless explicitly asked for archived
      query = query.neq('status', 'archived');
    }

    // 4. Difficulty filter
    if (difficulty && difficulty !== 'all') {
      query = query.eq('difficulty', difficulty);
    }

    // 5. Source / Origin filter
    if (source && source !== 'all') {
      if (source === 'manual') {
        query = query.or('origin_type.eq.manual,origin_type.is.null');
      } else if (['pyq', 'mock', 'practice_set', 'imported'].includes(source)) {
        query = query.eq('origin_type', source);
      } else {
        query = query.ilike('source', `%${source}%`);
      }
    }

    // 6. Date Range filters
    if (startDate) {
      const s = new Date(startDate);
      s.setHours(0, 0, 0, 0);
      query = query.gte('created_at', s.toISOString());
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      query = query.lte('created_at', e.toISOString());
    }

    // 7. Search query
    // A question number (AP11) opens exactly that question, not AP110 or texts that mention it
    const code = search ? parseQuestionCode(search)?.code : undefined;
    const { data: byCode } = code
      ? await supabase.from('questions').select('id').eq('admin_code', code).maybeSingle()
      : { data: null };
    if (byCode) {
      query = query.eq('id', byCode.id);
    } else if (search) {
      query = query.or(
        ilikeAny(['admin_code', 'question_text', 'question_text_hi', 'explanation', 'explanation_hi'], search)
      );
    }

    // 8. Order and Pagination
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    // A paper is read in its own order
    if (paperId) query = query.order('question_number', { ascending: true, nullsFirst: false });
    query = query
      .order('created_at', { ascending: false })
      // Questions uploaded together share a timestamp: without this, pages repeat or miss some
      .order('id', { ascending: true })
      .range(from, to);

    const { data, error, count } = await query;
    // PGRST103: the requested page is past the end
    if (error && error.code !== 'PGRST103') throw error;

    return NextResponse.json({
      success: true,
      questions: data || [],
      totalCount: count ?? (data?.length || 0),
      page,
      pageSize,
      totalPages: Math.ceil((count ?? (data?.length || 0)) / pageSize),
    });
  } catch (err: any) {
    console.error('[AdminQuestionsAPI] Error:', err);
    const isMissingKey = err.message?.includes('SUPABASE_SERVICE_ROLE_KEY');
    return NextResponse.json(
      {
        success: false,
        error: isMissingKey
          ? 'Server configuration error: SUPABASE_SERVICE_ROLE_KEY is required for administrative operations.'
          : (err.message || 'Failed to fetch admin questions'),
        code: isMissingKey ? 'MISSING_SERVICE_ROLE_KEY' : 'FETCH_FAILED',
      },
      {
        status: isMissingKey ? 503 : 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
