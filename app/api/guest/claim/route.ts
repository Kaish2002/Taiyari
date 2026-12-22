import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { validateMutationOrigin } from '@/lib/security/originProtection';
import { guestTokenHash, setGuestCookie } from '@/lib/guest/guestSession';

export const dynamic = 'force-dynamic';

/** POST: moves what this browser did as a guest to the account that is now signed in. */
export async function POST(req: NextRequest) {
  try {
    if (!validateMutationOrigin(req).valid) {
      return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
    }
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ success: false, error: 'Sign in first.' }, { status: 401 });
    const tokenHash = guestTokenHash(req);
    let moved = false;
    if (tokenHash) {
      const supabase = getPyqServerSupabase();
      const { data: profile } = await supabase.from('profiles').select('id').eq('clerk_user_id', userId).maybeSingle();
      // The account may still be being set up; the browser tries again on the next visit
      if (!profile) return NextResponse.json({ success: false, error: 'Account not ready yet.' }, { status: 409 });
      const { data, error } = await supabase.rpc('claim_guest', { p_token_hash: tokenHash, p_profile_id: profile.id });
      if (error) throw error;
      moved = data === true;
    }
    const res = NextResponse.json({ success: true, moved });
    setGuestCookie(res, null);
    return res;
  } catch (err) {
    console.error('[guest claim] failed:', err);
    return NextResponse.json({ success: false, error: 'Your guest results could not be moved yet.' }, { status: 500 });
  }
}
