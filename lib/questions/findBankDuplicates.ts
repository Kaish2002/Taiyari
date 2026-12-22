import type { SupabaseClient } from '@supabase/supabase-js';
import { normalizeQuestionText } from './questionText';

export interface BankMatch {
  id: string;
  exam_id: string | null;
  options: string[];
}

/**
 * Looks up every given statement (already normalized) in the whole bank and returns the
 * questions that share it. Archived questions are ignored.
 */
export async function findBankDuplicates(
  supabase: SupabaseClient,
  normalizedTexts: string[]
): Promise<Record<string, BankMatch[]>> {
  const wanted = new Set(normalizedTexts.filter(Boolean));
  const hits: { id: string; exam_id: string | null; text: string }[] = [];
  if (wanted.size === 0) return {};

  // Walk by id rather than by offset: the server may cap a page below what we ask for.
  let lastId: string | null = null;
  for (;;) {
    let query = supabase
      .from('questions')
      .select('id, exam_id, question_text')
      .neq('status', 'archived')
      .order('id', { ascending: true })
      .limit(1000);
    if (lastId) query = query.gt('id', lastId);
    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) break;
    for (const q of data as { id: string; exam_id: string | null; question_text: string }[]) {
      const text = normalizeQuestionText(q.question_text);
      if (wanted.has(text)) hits.push({ id: q.id, exam_id: q.exam_id, text });
    }
    lastId = (data[data.length - 1] as { id: string }).id;
  }

  const optionsById = new Map<string, string[]>();
  for (let i = 0; i < hits.length; i += 100) {
    const { data, error } = await supabase
      .from('question_options')
      .select('question_id, option_text')
      .in('question_id', hits.slice(i, i + 100).map((h) => h.id));
    if (error) throw error;
    for (const o of (data || []) as { question_id: string; option_text: string }[]) {
      optionsById.set(o.question_id, [...(optionsById.get(o.question_id) || []), o.option_text]);
    }
  }

  const result: Record<string, BankMatch[]> = {};
  for (const hit of hits) {
    (result[hit.text] ||= []).push({ id: hit.id, exam_id: hit.exam_id, options: optionsById.get(hit.id) || [] });
  }
  return result;
}
