import type { SupabaseClient } from '@supabase/supabase-js';

/** Practice sets and mock tests both hold ordered links to bank questions. */
export type QuestionContainer = 'practice_set' | 'mock_test';

const LINKS = {
  practice_set: { table: 'practice_set_questions', idColumn: 'practice_set_id' },
  mock_test: { table: 'mock_test_questions', idColumn: 'test_id' },
} as const;

export interface ContainerQuestionLink {
  question_id: string;
  marks: number;
  negative_marks: number;
  /** Mock tests only. */
  section_name?: string | null;
}

/** Position after the last question already in the set or test. */
export async function getNextQuestionOrder(
  supabase: SupabaseClient,
  container: QuestionContainer,
  containerId: string
): Promise<number> {
  const { table, idColumn } = LINKS[container];
  const { data, error } = await supabase
    .from(table)
    .select('question_order')
    .eq(idColumn, containerId)
    .order('question_order', { ascending: false })
    .limit(1);
  if (error) throw error;
  return (data?.[0]?.question_order || 0) + 1;
}

/**
 * Links questions to a set or test, numbering from `startOrder`. Questions that are
 * already linked are left where they are. Returns how many links were added, and throws
 * when the database refuses, so a question can never go missing silently.
 */
export async function linkQuestions(
  supabase: SupabaseClient,
  container: QuestionContainer,
  containerId: string,
  links: ContainerQuestionLink[],
  startOrder: number
): Promise<number> {
  if (links.length === 0) return 0;
  const { table, idColumn } = LINKS[container];
  const rows = links.map((link, i) => ({
    [idColumn]: containerId,
    question_id: link.question_id,
    question_order: startOrder + i,
    marks: link.marks,
    negative_marks: link.negative_marks,
    ...(container === 'mock_test' ? { section_name: link.section_name || 'General Section' } : {}),
  }));
  const { data, error } = await supabase
    .from(table)
    .upsert(rows, { onConflict: `${idColumn},question_id`, ignoreDuplicates: true })
    .select('question_id');
  if (error) throw error;
  return data?.length || 0;
}

/**
 * Publishing a set or test also publishes the draft questions inside it; otherwise
 * students would open it and find questions missing. Returns how many were published.
 */
export async function publishDraftQuestions(
  supabase: SupabaseClient,
  container: QuestionContainer,
  containerId: string
): Promise<number> {
  const { table, idColumn } = LINKS[container];
  const { data: links, error } = await supabase.from(table).select('question_id').eq(idColumn, containerId);
  if (error) throw error;

  const ids = (links || []).map((l: any) => l.question_id as string);
  let published = 0;
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error: updErr } = await supabase
      .from('questions')
      .update({ status: 'published', updated_at: new Date().toISOString() })
      .in('id', ids.slice(i, i + 100))
      .eq('status', 'draft')
      .select('id');
    if (updErr) throw updErr;
    published += data?.length || 0;
  }
  return published;
}
