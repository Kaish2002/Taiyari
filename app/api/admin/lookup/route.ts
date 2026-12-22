import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { parseQuestionCode } from '@/lib/questions/questionCode';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { authorized } = await verifyAdminRequest({ request: req });
    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin privileges required.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const rawQuery = searchParams.get('q') || '';
    const q = rawQuery.trim();

    if (!q) {
      return NextResponse.json({ questions: [], papers: [] });
    }

    const parsed = parseQuestionCode(q);
    const supabase = getPyqServerSupabase();
    let questions: any[] = [];
    let papers: any[] = [];

    if (parsed?.prefix === 'B') {
      const { data, error } = await supabase
        .from('pyq_papers')
        .select('id, admin_code, title, year, shift')
        .eq('admin_code', parsed.code)
        .limit(1);
      if (error) throw error;
      papers = data || [];
    } else if (parsed) {
      const { data, error } = await supabase
        .from('questions')
        .select('id, admin_code, question_text')
        .eq('admin_code', parsed.code)
        .limit(1);
      if (error) throw error;
      questions = data || [];
    }

    return NextResponse.json({ questions, papers });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Lookup failed' },
      { status: 500 }
    );
  }
}
