import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { authorized } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin privileges required.' },
        { status: 403 }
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
      .select(
        '*, options:question_options(*), exam:exams(*), section:exam_sections(*, stage:exam_stages(*)), exam_topic:exam_topics(*), subject:subjects(*), topic:topics(*)'
      )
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
    return NextResponse.json(
      { error: err.message || 'Failed to fetch admin questions' },
      { status: 500 }
    );
  }
}
