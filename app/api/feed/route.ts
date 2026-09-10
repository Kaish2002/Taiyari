import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = await createClient();

  // Determine the current authenticated user via the existing session mechanism.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Authenticated: request the personalized 20-question feed via the existing RPC.
  // get_personalized_feed is SECURITY DEFINER and guards cross-user access using
  // auth.uid(), so it only ever returns the caller's own personalized questions.
  if (user) {
    try {
      const { data: feed, error } = await supabase.rpc('get_personalized_feed', {
        p_user_id: user.id,
        p_limit: 20,
        p_topic_id: null,
      });

      // Use personalized results only when the RPC succeeds and returns questions.
      if (!error && Array.isArray(feed) && feed.length > 0) {
        return NextResponse.json({ personalized: true, questions: feed });
      }
      // On error or empty results, fall through to the generic latest-PYQ feed
      // so the homepage remains functional.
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
      explanation,
      explanation_hi,
      explanation_image_path,
      correct_option,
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
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ personalized: false, questions: [] });
  }

  return NextResponse.json({ personalized: false, questions: questions || [] });
}
