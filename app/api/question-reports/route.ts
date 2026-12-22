import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { checkRateLimitDurable, recordFailedAttemptDurable } from '@/lib/security/durableRateLimit';
import { validateMutationOrigin } from '@/lib/security/originProtection';
import { isValidUuid } from '@/lib/utils/bulkImporter';
import { REPORT_REASONS } from '@/lib/questions/reportReasons';

export const dynamic = 'force-dynamic';

const MAX_PER_HOUR = 20;
const HOUR_MS = 60 * 60 * 1000;

/**
 * POST: a student (signed in or not) reports a mistake in a question. They only know its
 * number in their test ("Q5 in Mock 1"); the admin page adds the real question number.
 */
export async function POST(req: NextRequest) {
  try {
    if (!validateMutationOrigin(req).valid) {
      return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
    }
    const body = await req.json().catch(() => ({}));
    const questionId = String(body.question_id || '');
    const reason = REPORT_REASONS.find((r) => r.value === body.reason);
    const position = Number(body.position);
    if (!isValidUuid(questionId) || !reason) {
      return NextResponse.json({ success: false, error: 'Choose what is wrong with the question.' }, { status: 400 });
    }

    const supabase = getPyqServerSupabase();
    const ip = (req.headers.get('x-forwarded-for')?.split(',')[0] || req.headers.get('x-real-ip') || 'unknown').trim();
    const key = `question-report:ip:${ip}`;
    if (!(await checkRateLimitDurable(key, MAX_PER_HOUR, HOUR_MS, supabase)).allowed) {
      return NextResponse.json({ success: false, error: 'Too many reports. Please try again in an hour.' }, { status: 429 });
    }

    let profileId: string | null = null;
    const { userId } = await auth();
    if (userId) {
      const { data } = await supabase.from('profiles').select('id').eq('clerk_user_id', userId).maybeSingle();
      profileId = data?.id || null;
    }

    const { error } = await supabase.from('question_reports').insert({
      question_id: questionId,
      user_id: profileId,
      report_type: reason.value,
      details: String(body.details || '').trim().slice(0, 1000),
      seen_in: String(body.seen_in || '').trim().slice(0, 200) || null,
      seen_position: Number.isInteger(position) && position > 0 && position < 10000 ? position : null,
    });
    if (error) {
      console.error('[question-reports] insert failed:', error);
      return NextResponse.json({ success: false, error: 'The report could not be sent. Please try again.' }, { status: 500 });
    }
    await recordFailedAttemptDurable(key, HOUR_MS, supabase);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[question-reports] unexpected error:', err);
    return NextResponse.json({ success: false, error: 'The report could not be sent. Please try again.' }, { status: 500 });
  }
}
