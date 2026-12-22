import { NextResponse } from 'next/server';
import { getClerkServerSupabase } from '@/lib/supabase/clerkServerClient';
import { keepPublished } from '@/lib/practice/keepPublished';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { userId: clerkUserId, supabase } = await getClerkServerSupabase();

  // If a Clerk user is authenticated, attempt the personalized feed path
  if (clerkUserId) {
    try {
      // Resolve internal profile UUID using the verified SECURITY DEFINER helper function
      const { data: profileId, error: profileError } = await supabase.rpc('current_user_profile_id');

      if (!profileError && profileId) {
        const { data: feed, error } = await supabase.rpc('get_personalized_feed', {
          p_user_id: profileId,
          p_limit: 20,
          p_topic_id: null,
        });

        // Use personalized results only when the RPC succeeds and returns questions.
        const live = (!error && Array.isArray(feed) ? await keepPublished(supabase, feed) : []).map(
          // Answers never leave with the question
          ({ correct_option: _c, explanation: _e, explanation_hi: _h, explanation_image_path: _i, ...question }) => question
        );
        if (live.length > 0) {
          return NextResponse.json({ personalized: true, questions: live });
        }
      }
      // On error, empty results, or pending Phase 4C RPC constraint, fall through to generic feed
    } catch {
      // Fall through to the generic feed.
    }
  }

  // Generic fallback for anonymous visitors, RPC errors, or zero results:
  // the latest 20 PYQs (unchanged from the previous homepage behavior).
  const { data: questions, error } = await supabase
    .from('questions')
    .select(`
      id,
      question_text,
      question_text_hi,
      question_image,
      difficulty,
      is_pyq,
      year,
      shift,
      marks,
      negative_marks,
      language,
      subject:subjects(id, name, slug),
      topic:topics(id, name, slug),
      exam:exams(id, name, slug),
      options:question_options(id, option_key, option_text, option_text_hi, option_image)
    `)
    .eq('is_pyq', true)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ personalized: false, questions: [] });
  }

  return NextResponse.json({ personalized: false, questions: questions || [] });
}
