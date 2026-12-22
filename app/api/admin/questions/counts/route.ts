import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { countQuestions } from '@/lib/admin/overview';
import { isUuid } from '@/lib/utils/personalization';

export const dynamic = 'force-dynamic';

/** GET ?examId=: how many questions are live, drafts, without a topic and so on. */
export async function GET(req: NextRequest) {
  const { authorized } = await verifyAdminRequest({ permission: 'manage_questions', request: req });
  if (!authorized) {
    return NextResponse.json({ success: false, error: 'Unauthorized: Admin privileges required.' }, { status: 403 });
  }
  const examId = req.nextUrl.searchParams.get('examId');
  if (examId && !isUuid(examId)) return NextResponse.json({ success: false, error: 'Invalid exam.' }, { status: 400 });
  try {
    return NextResponse.json({ success: true, counts: await countQuestions(getPyqServerSupabase(), examId) });
  } catch (err) {
    console.error('[admin question counts] failed:', err);
    return NextResponse.json({ success: false, error: 'The counts could not be loaded.' }, { status: 500 });
  }
}
