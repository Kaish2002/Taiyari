import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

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

    // Match A-code: e.g. a1847, A1847, " a1847 ", A001
    const aMatch = q.match(/^([Aa])\s*(\d+)$/);
    // Match B-code: e.g. b247, B247, " b247 ", B001
    const bMatch = q.match(/^([Bb])\s*(\d+)$/);

    const supabase = getPyqServerSupabase();
    let questions: any[] = [];
    let papers: any[] = [];

    if (aMatch) {
      const num = parseInt(aMatch[2], 10);
      const standardCode = num < 1000 ? `A${String(num).padStart(3, '0')}` : `A${num}`;
      const { data: qData } = await supabase
        .from('questions')
        .select('id, admin_code, question_text')
        .or(`admin_code.eq.${standardCode},admin_code.ilike.${q}`)
        .limit(5);

      if (qData) questions = qData;
    }

    if (bMatch) {
      const num = parseInt(bMatch[2], 10);
      const standardCode = num < 1000 ? `B${String(num).padStart(3, '0')}` : `B${num}`;
      const { data: bData } = await supabase
        .from('pyq_papers')
        .select('id, admin_code, title, year, shift')
        .or(`admin_code.eq.${standardCode},admin_code.ilike.${q}`)
        .limit(5);

      if (bData) papers = bData;
    }

    return NextResponse.json({ questions, papers });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Lookup failed' },
      { status: 500 }
    );
  }
}
