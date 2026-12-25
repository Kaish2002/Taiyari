import { cache } from 'react';
import { addPublicAnswers } from '@/lib/questions/publicAnswers';
import { supabase } from '@/lib/supabase/client';

/** Questions on one page of the all-years archive. */
export const ARCHIVE_PAGE_SIZE = 25;

/** Everything a question card shows, except the answers. */
export const ARCHIVE_QUESTION_COLUMNS = `
  id,
  question_number,
  section_id,
  exam_topic_id,
  question_text,
  question_text_hi,
  question_image,
  difficulty,
  year,
  shift,
  marks,
  negative_marks,
  is_pyq,
  section:exam_sections(id, name, slug),
  exam_topic:exam_topics(id, name, slug),
  options:question_options(id, option_key, option_text, option_text_hi, option_image)
`;

export const getExamBySlug = cache(async (slug: string) => {
  const { data } = await supabase.from('exams').select('*').eq('slug', slug).maybeSingle();
  return data;
});

/** Adds the answers and puts each question's options in A, B, C, D order. */
export async function toArchiveQuestions(rows: any[] | null) {
  return (await addPublicAnswers(rows)).map((q: any) => ({
    ...q,
    options: (q.options || []).sort((a: any, b: any) => (a.option_key || '').localeCompare(b.option_key || '')),
  }));
}

/**
 * The years an exam has questions for, newest first. Most come from its papers. Only
 * questions from other years are looked up, because one reply holds 1,000 rows at most.
 */
export async function getArchiveYears(examId: string, paperYears: number[]): Promise<number[]> {
  const years = new Set(paperYears);
  for (;;) {
    // 0 keeps the list from being empty
    const { data } = await supabase
      .from('questions')
      .select('year')
      .eq('exam_id', examId)
      .eq('is_pyq', true)
      .eq('status', 'published')
      .not('year', 'in', `(${[0, ...Array.from(years)].join(',')})`)
      .limit(1000);
    if (!data || data.length === 0) break;
    data.forEach((q) => years.add(q.year));
  }
  return Array.from(years).sort((a, b) => b - a);
}

/** One page of an exam's previous year questions, newest year first, and how many there are. */
export async function getArchiveQuestions(examId: string, page: number, sectionId?: string) {
  let query = supabase
    .from('questions')
    .select(ARCHIVE_QUESTION_COLUMNS, { count: 'exact' })
    .eq('exam_id', examId)
    .eq('is_pyq', true)
    .eq('status', 'published');
  if (sectionId) query = query.eq('section_id', sectionId);
  const from = (page - 1) * ARCHIVE_PAGE_SIZE;
  const { data, count } = await query
    .order('year', { ascending: false })
    .order('question_number', { ascending: true })
    // Two papers of one year share question numbers; the id keeps the order fixed between pages
    .order('id', { ascending: true })
    .range(from, from + ARCHIVE_PAGE_SIZE - 1);
  return { questions: await toArchiveQuestions(data), total: count || 0 };
}
