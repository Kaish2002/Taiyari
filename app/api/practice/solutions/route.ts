import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { validateMutationOrigin } from '@/lib/security/originProtection';
import { checkRateLimit, recordFailedAttempt } from '@/lib/security/rateLimit';
import { clientIp } from '@/lib/security/clientIp';
import { isValidUuid } from '@/lib/utils/bulkImporter';

export const dynamic = 'force-dynamic';

const MAX_IDS = 100;
const MAX_REQUESTS = 600;
const WINDOW_MS = 10 * 60 * 1000;

/**
 * POST { ids, practice_set_id? }: answers of published practice questions, asked for after
 * the student has answered. Questions made for a mock test are refused unless they are in
 * the published practice set named; a test shows its answers after it is submitted.
 */
export async function POST(req: NextRequest) {
  if (!validateMutationOrigin(req).valid) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const ids: string[] = Array.isArray(body.ids) ? body.ids.filter((id: unknown) => typeof id === 'string' && isValidUuid(id)) : [];
  if (ids.length === 0 || ids.length > MAX_IDS) {
    return NextResponse.json({ success: false, error: `Ask for 1 to ${MAX_IDS} questions.` }, { status: 400 });
  }
  const key = `solutions:${clientIp(req)}`;
  if (!checkRateLimit(key, MAX_REQUESTS, WINDOW_MS).allowed) {
    return NextResponse.json({ success: false, error: 'Too many requests. Please wait a few minutes.' }, { status: 429 });
  }
  recordFailedAttempt(key, WINDOW_MS);

  try {
    const supabase = getPyqServerSupabase();
    const { data, error } = await supabase
      .from('questions')
      .select('id, origin_type, correct_option, explanation, explanation_hi, explanation_image_path')
      .in('id', ids)
      .eq('status', 'published');
    if (error) throw error;

    let inSet = new Set<string>();
    if (isValidUuid(body.practice_set_id) && data.some((q) => q.origin_type === 'mock')) {
      const { data: links, error: linkError } = await supabase
        .from('practice_set_questions')
        .select('question_id, practice_set:practice_sets!inner(status)')
        .eq('practice_set_id', body.practice_set_id)
        .eq('practice_set.status', 'published')
        .in('question_id', ids);
      if (linkError) throw linkError;
      inSet = new Set(links.map((l) => l.question_id));
    }

    const solutions = Object.fromEntries(
      data
        .filter((q) => q.origin_type !== 'mock' || inSet.has(q.id))
        .map(({ id, origin_type: _origin, ...solution }) => [id, solution])
    );
    return NextResponse.json({ success: true, solutions }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[practice solutions] failed:', err);
    return NextResponse.json({ success: false, error: 'The answers could not be loaded. Please try again.' }, { status: 500 });
  }
}
