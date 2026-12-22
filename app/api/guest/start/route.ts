import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { checkRateLimitDurable, recordFailedAttemptDurable } from '@/lib/security/durableRateLimit';
import { validateMutationOrigin } from '@/lib/security/originProtection';
import { clientIp } from '@/lib/security/clientIp';
import { createGuest, setGuestCookie } from '@/lib/guest/guestSession';

export const dynamic = 'force-dynamic';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Schools, hostels and mobile networks share one address
const MAX_PER_HOUR = 100;
const HOUR_MS = 60 * 60 * 1000;

/** POST { name, email? }: starts a guest session, so tests and practice work without an account. */
export async function POST(req: NextRequest) {
  try {
    if (!validateMutationOrigin(req).valid) {
      return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
    }
    const body = await req.json().catch(() => ({}));
    const name = String(body.name || '').replace(/\s+/g, ' ').trim();
    const email = String(body.email || '').trim();
    if (!name || name.length > 80) {
      return NextResponse.json({ success: false, error: 'Enter your name (up to 80 letters).' }, { status: 400 });
    }
    if (email && (!EMAIL.test(email) || email.length > 254)) {
      return NextResponse.json({ success: false, error: 'This email address does not look right. You can also leave it empty.' }, { status: 400 });
    }

    const key = `guest-start:${clientIp(req)}`;
    const supabase = getPyqServerSupabase();
    if (!(await checkRateLimitDurable(key, MAX_PER_HOUR, HOUR_MS, supabase)).allowed) {
      return NextResponse.json({ success: false, error: 'Too many new visitors from this network. Try again later or sign in.' }, { status: 429 });
    }
    const token = await createGuest(name, email || null);
    await recordFailedAttemptDurable(key, HOUR_MS, supabase);

    const res = NextResponse.json({ success: true, name });
    setGuestCookie(res, token);
    return res;
  } catch (err) {
    console.error('[guest start] failed:', err);
    return NextResponse.json({ success: false, error: 'Could not start. Please try again.' }, { status: 500 });
  }
}
