import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

const STATUSES = ['open', 'in_progress', 'resolved', 'rejected'];
const LIMIT = 200;

const refused = () =>
  NextResponse.json({ success: false, error: 'Unauthorized: Admin privileges required.' }, { status: 403 });

/** GET ?status=open|resolved: question reports, newest first, with the admin-only question number. */
export async function GET(req: NextRequest) {
  const { authorized } = await verifyAdminRequest({ permission: 'manage_support', request: req });
  if (!authorized) return refused();
  const done = req.nextUrl.searchParams.get('status') === 'resolved';
  const { data, error, count } = await getPyqServerSupabase()
    .from('question_reports')
    .select(
      'id, report_type, details, status, seen_in, seen_position, created_at, question:questions(id, admin_code, question_text, status, exam:exams(name))',
      { count: 'exact' }
    )
    .in('status', done ? ['resolved', 'rejected'] : ['open', 'in_progress'])
    .order('created_at', { ascending: false })
    .limit(LIMIT);
  if (error) {
    console.error('[admin question-reports] load failed:', error);
    return NextResponse.json({ success: false, error: 'Could not load the question reports.' }, { status: 500 });
  }
  return NextResponse.json({ success: true, reports: data, total: count });
}

/** PATCH { id, status } */
export async function PATCH(req: NextRequest) {
  const { authorized } = await verifyAdminRequest({ permission: 'manage_support', request: req });
  if (!authorized) return refused();
  const { id, status } = await req.json().catch(() => ({}));
  if (!id || !STATUSES.includes(status)) {
    return NextResponse.json({ success: false, error: 'Invalid report or status.' }, { status: 400 });
  }
  const { data, error } = await getPyqServerSupabase()
    .from('question_reports')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id');
  if (error || !data?.length) {
    return NextResponse.json({ success: false, error: 'The report could not be updated.' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
