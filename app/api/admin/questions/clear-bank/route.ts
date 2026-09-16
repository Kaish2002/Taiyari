import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    // 1. Verify admin privileges
    const { authorized, userId } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Validate confirmation payload
    const body = await req.json().catch(() => ({}));
    const confirmation = typeof body.confirmation === 'string' ? body.confirmation.trim() : '';

    if (confirmation !== 'DELETE ALL QUESTIONS') {
      return NextResponse.json(
        {
          success: false,
          error: 'Explicit confirmation required. Please type "DELETE ALL QUESTIONS" to confirm.',
          code: 'CONFIRMATION_MISMATCH',
        },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabase = getPyqServerSupabase();

    // 3. Execute atomic clear RPC function
    const { data: rpcData, error: rpcError } = await supabase.rpc('admin_clear_all_questions');

    if (rpcError) {
      console.error('Failed to execute admin_clear_all_questions:', rpcError);
      return NextResponse.json(
        {
          success: false,
          error: rpcError.message || 'Database error occurred during question bank reset.',
          details: rpcError.details,
          code: 'DATABASE_ERROR',
        },
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 4. Log admin activity if table exists
    try {
      if (userId) {
        await supabase.from('admin_activity_logs').insert([
          {
            admin_id: userId,
            action: 'clear_question_bank',
            target_type: 'questions',
            details: rpcData,
            created_at: new Date().toISOString(),
          },
        ]);
      }
    } catch (logErr) {
      console.warn('Non-fatal: could not write to admin_activity_logs:', logErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Question bank has been successfully reset. All parent exams, sections, and taxonomy remain intact.',
      data: rpcData,
    });
  } catch (err: any) {
    console.error('Unhandled exception in /api/admin/questions/clear-bank:', err);
    return NextResponse.json(
      { success: false, error: 'An unexpected internal error occurred while clearing the question bank.', code: 'SERVER_ERROR' },
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
