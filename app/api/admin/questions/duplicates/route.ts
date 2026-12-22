import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { findBankDuplicates } from '@/lib/questions/findBankDuplicates';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Body: { texts: string[] } (normalized statements). Returns the bank questions sharing them. */
export async function POST(req: NextRequest) {
  try {
    const { authorized } = await verifyAdminRequest({ permission: 'manage_questions', request: req });
    if (!authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin privileges required.' }, { status: 403 });
    }
    const body = await req.json().catch(() => ({}));
    const texts = Array.isArray(body.texts) ? body.texts.filter((t: unknown): t is string => typeof t === 'string') : [];
    const matches = await findBankDuplicates(getPyqServerSupabase(), texts);
    return NextResponse.json({ success: true, matches });
  } catch (err) {
    console.error('[QuestionDuplicatesAPI] Error:', err);
    return NextResponse.json({ success: false, error: 'Could not check the question bank for duplicates.' }, { status: 500 });
  }
}
