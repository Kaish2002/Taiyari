import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { authorized } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { searchParams } = new URL(req.url);
    const unclassified = searchParams.get('unclassified') === 'true';
    const examId = searchParams.get('examId');
    const sectionId = searchParams.get('sectionId');
    const topicId = searchParams.get('topicId');
    const search = searchParams.get('search');

    const supabase = getPyqServerSupabase();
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
        section:exam_sections(id, name, slug, stage:exam_stages(id, name, slug)),
        exam_topic:exam_topics(id, name, slug),
        subject:subjects(id, name, slug),
        topic:topics(id, name, slug)
      `)
      .neq('status', 'archived')
      .order('created_at', { ascending: false });

    if (unclassified) {
      query = query.or('exam_id.is.null,section_id.is.null,exam_topic_id.is.null');
    } else if (examId && sectionId) {
      query = query.eq('exam_id', examId);
      if (topicId) {
        query = query.eq('exam_topic_id', topicId);
      } else {
        query = query.eq('section_id', sectionId);
      }
    } else if (!search) {
      return NextResponse.json({ questions: [] });
    }

    if (search) {
      query = query.or(`admin_code.ilike.%${search}%,question_text.ilike.%${search}%,question_text_hi.ilike.%${search}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ questions: data || [] });
  } catch (err: any) {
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
