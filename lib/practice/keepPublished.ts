import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Drops questions that are not published. get_personalized_feed() does not look at the
 * status itself, so its result must pass through here before a student sees it.
 */
export async function keepPublished<T extends { id: string }>(
  supabase: SupabaseClient,
  questions: T[]
): Promise<T[]> {
  if (questions.length === 0) return [];
  const { data, error } = await supabase
    .from('questions')
    .select('id')
    .in('id', questions.map((q) => q.id))
    .eq('status', 'published');
  if (error) throw error;
  const live = new Set((data || []).map((q: { id: string }) => q.id));
  return questions.filter((q) => live.has(q.id));
}
