import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { validateMutationOrigin } from '@/lib/security/originProtection';
import { isValidUuid } from '@/lib/utils/bulkImporter';
import { guestTokenHash } from '@/lib/guest/guestSession';

export const dynamic = 'force-dynamic';

const ACTIONS = ['start', 'questions', 'save', 'submit', 'result', 'practice', 'practice_set', 'practice_plan'];

/**
 * POST { action, args }: runs a test or practice step as the guest in the cookie.
 * POST { share_key }: the result behind a private link; needs no cookie.
 * All checks (own attempt, deadline, grading) are in the database functions.
 */
export async function POST(req: NextRequest) {
  if (!validateMutationOrigin(req).valid) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }
  const { action, args, share_key: shareKey } = await req.json().catch(() => ({}));
  try {
    const supabase = getPyqServerSupabase();
    if (shareKey !== undefined) {
      if (!isValidUuid(shareKey)) return NextResponse.json({ success: false, error: 'Attempt not found' }, { status: 404 });
      const { data, error } = await supabase.rpc('shared_attempt_result', { p_share_key: shareKey });
      if (error) return NextResponse.json({ success: false, error: 'Attempt not found' }, { status: 404 });
      return NextResponse.json({ success: true, data });
    }

    const tokenHash = guestTokenHash(req);
    if (!tokenHash) return NextResponse.json({ success: false, error: 'NO_GUEST' }, { status: 401 });
    if (!ACTIONS.includes(action)) return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
    const { data, error } = await supabase.rpc('guest_call', { p_token_hash: tokenHash, p_action: action, p_args: args || {} });
    if (error?.code === '28000') return NextResponse.json({ success: false, error: 'NO_GUEST' }, { status: 401 });
    if (error) {
      console.error(`[guest ${action}] failed:`, error.message);
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error('[guest attempt] failed:', err);
    return NextResponse.json({ success: false, error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
