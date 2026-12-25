import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { checkRateLimitDurable, recordFailedAttemptDurable } from '@/lib/security/durableRateLimit';
import { validateMutationOrigin } from '@/lib/security/originProtection';

export const dynamic = 'force-dynamic';

const QUERY_TYPES = new Set([
  'technical_issue', 'mock_test_issue', 'question_report', 'account_issue', 'content_request', 'other',
]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LIMITS = { name: 120, email: 254, message: 5000 };

// At most 5 tickets per hour per IP, and 5 per hour per signed-in user.
const MAX_PER_WINDOW = 5;
const WINDOW_MS = 60 * 60 * 1000;

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd ? fwd.split(',')[0] : req.headers.get('x-real-ip') || 'unknown').trim();
}

/**
 * POST /api/support
 * Creates a support ticket. Replaces direct browser inserts into
 * public.support_requests so tickets work for logged-out visitors and are
 * rate limited and size checked on the server.
 */
export async function POST(req: NextRequest) {
  try {
    const originCheck = validateMutationOrigin(req);
    if (!originCheck.valid) {
      return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    // Honeypot: real users never fill this hidden field.
    if (typeof body.website === 'string' && body.website.trim()) {
      return NextResponse.json({ success: true });
    }

    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim();
    const message = String(body.message ?? '').trim();
    const queryType = QUERY_TYPES.has(body.query_type) ? body.query_type : 'other';

    if (!name || !email || !message) {
      return NextResponse.json({ success: false, error: 'Please fill out all required fields.' }, { status: 400 });
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ success: false, error: 'Please provide a valid email address.' }, { status: 400 });
    }
    if (name.length > LIMITS.name || email.length > LIMITS.email || message.length > LIMITS.message) {
      return NextResponse.json(
        { success: false, error: `Message is too long (max ${LIMITS.message} characters).` },
        { status: 400 }
      );
    }

    const supabase = getPyqServerSupabase();

    // Resolve the signed-in student's profile (optional).
    let profileId: string | null = null;
    const { userId: clerkUserId } = await auth();
    if (clerkUserId) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('clerk_user_id', clerkUserId)
        .maybeSingle();
      profileId = profile?.id || null;
    }

    const keys = [`support:ip:${clientIp(req)}`];
    if (profileId) keys.push(`support:user:${profileId}`);
    for (const key of keys) {
      const status = await checkRateLimitDurable(key, MAX_PER_WINDOW, WINDOW_MS, supabase);
      if (!status.allowed) {
        return NextResponse.json(
          { success: false, error: 'Too many requests. Please try again in an hour or email support@taiyaribook.com.', code: 'RATE_LIMITED' },
          { status: 429 }
        );
      }
    }

    const { error } = await supabase.from('support_requests').insert({
      user_id: profileId,
      name,
      email,
      query_type: queryType,
      message,
      status: 'open',
    });
    if (error) {
      console.error('[support] insert failed:', error);
      return NextResponse.json({ success: false, error: 'Unable to submit your inquiry right now.' }, { status: 500 });
    }

    // Count every accepted ticket against the window (not only failures).
    await Promise.all(keys.map((key) => recordFailedAttemptDurable(key, WINDOW_MS, supabase)));

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[support] unhandled error:', err);
    return NextResponse.json({ success: false, error: 'An unexpected error occurred.' }, { status: 500 });
  }
}
