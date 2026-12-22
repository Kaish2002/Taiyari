import 'server-only';
import { getPyqServerSupabase, isServiceRoleConfigured } from '@/lib/supabase/pyqServerClient';

const CHUNK = 100;

/**
 * Solved papers are public, but the answer columns are closed to visitors. Pages load
 * their questions as the visitor and add the answers here, on the server, so a question
 * the visitor may not see never gets this far.
 */
export async function addPublicAnswers<T extends { id: string }>(questions: T[] | null | undefined): Promise<T[]> {
  const list = questions || [];
  if (list.length === 0 || !isServiceRoleConfigured()) return list;
  const supabase = getPyqServerSupabase();
  const answers = new Map<string, object>();
  for (let i = 0; i < list.length; i += CHUNK) {
    const { data, error } = await supabase
      .from('questions')
      .select('id, correct_option, explanation, explanation_hi, explanation_image_path')
      .in('id', list.slice(i, i + CHUNK).map((q) => q.id))
      .eq('status', 'published')
      .eq('is_pyq', true);
    if (error) throw error;
    data.forEach((row) => answers.set(row.id, row));
  }
  return list.map((q) => ({ ...q, ...answers.get(q.id) }));
}
