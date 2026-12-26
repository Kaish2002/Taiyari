import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { PYQ_CACHE_SECONDS, PYQ_CACHE_TAG } from '@/lib/pyq/pageCache';
import { addPublicAnswers } from '@/lib/questions/publicAnswers';
import { supabase } from '@/lib/supabase/client';

/** Questions on one page of the all-years archive. */
export const ARCHIVE_PAGE_SIZE = 25;

/** Everything a question card shows, except the answers. */
const ARCHIVE_QUESTION_COLUMNS = `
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

/**
 * A failed request must stop the page. The pages are cached, so an empty list in its place
 * would be shown to everyone until the next refresh.
 */
function rowsOf<T>({ data, error }: { data: T[] | null; error: unknown }): T[] {
  if (error) throw error;
  return data || [];
}

async function getExamBySlug(slug: string) {
  const { data, error } = await supabase.from('exams').select('*').eq('slug', slug).maybeSingle();
  if (error) throw error;
  return data;
}

/** Adds the answers and puts each question's options in A, B, C, D order. */
async function toArchiveQuestions(rows: any[] | null) {
  return (await addPublicAnswers(rows)).map((q: any) => ({
    ...q,
    options: (q.options || []).sort((a: any, b: any) => (a.option_key || '').localeCompare(b.option_key || '')),
  }));
}

/**
 * The years an exam has questions for, newest first. Most come from its papers. Only
 * questions from other years are looked up, because one reply holds 1,000 rows at most.
 */
async function getArchiveYears(examId: string, paperYears: number[]): Promise<number[]> {
  const years = new Set(paperYears);
  for (;;) {
    // 0 keeps the list from being empty
    const rows = rowsOf(await supabase
      .from('questions')
      .select('year')
      .eq('exam_id', examId)
      .eq('is_pyq', true)
      .eq('status', 'published')
      .not('year', 'in', `(${[0, ...Array.from(years)].join(',')})`)
      .limit(1000));
    if (rows.length === 0) break;
    rows.forEach((q) => years.add(q.year));
  }
  return Array.from(years).sort((a, b) => b - a);
}

/** One page of an exam's previous year questions, newest year first, and how many there are. */
async function getArchiveQuestions(examId: string, page: number, sectionId?: string, year?: number) {
  let query = supabase
    .from('questions')
    .select(ARCHIVE_QUESTION_COLUMNS, { count: 'exact' })
    .eq('exam_id', examId)
    .eq('is_pyq', true)
    .eq('status', 'published');
  if (sectionId) query = query.eq('section_id', sectionId);
  if (year) query = query.eq('year', year);
  const from = (page - 1) * ARCHIVE_PAGE_SIZE;
  const { data, count, error } = await query
    .order('year', { ascending: false })
    .order('question_number', { ascending: true })
    // Two papers of one year share question numbers; the id keeps the order fixed between pages
    .order('id', { ascending: true })
    .range(from, from + ARCHIVE_PAGE_SIZE - 1);
  // PGRST103: the page is past the last question
  if (error && error.code !== 'PGRST103') throw error;
  return { questions: await toArchiveQuestions(data), total: count || 0 };
}

/** Everything one archive page shows: all years, or a single one. Null when there is no such exam. */
async function loadArchive(slug: string, page: number, sectionSlug: string, year?: number) {
  const exam = await getExamBySlug(slug);
  if (!exam) return null;

  const [allPapers, subjects] = await Promise.all([
    supabase
      .from('pyq_papers')
      .select('id, exam_id, title, slug, year, shift, tier, exam_date, pdf_storage_path, question_pdf_path, question_pdf_path_hi, allow_download, total_questions, duration_minutes, has_answer_key, download_count, created_at')
      .eq('exam_id', exam.id)
      .eq('status', 'published')
      .eq('is_archived', false)
      .order('year', { ascending: false })
      .order('created_at', { ascending: false })
      .then(rowsOf),
    supabase
      .from('exam_sections')
      .select('id, name, slug')
      .eq('exam_id', exam.id)
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('name', { ascending: true })
      .then(rowsOf),
  ]);
  const section = subjects.find((s) => s.slug === sectionSlug);
  const [{ questions, total }, years] = await Promise.all([
    getArchiveQuestions(exam.id, page, section?.id, year),
    getArchiveYears(exam.id, allPapers.map((p) => p.year)),
  ]);

  return {
    exam,
    papers: year ? allPapers.filter((p) => p.year === year) : allPapers,
    subjects,
    section,
    questions,
    total,
    years,
  };
}

export type Archive = NonNullable<Awaited<ReturnType<typeof loadArchive>>>;

/** For the first pages, which are cached whole. cache() lets a page and its metadata share one load. */
export const getArchive = cache(loadArchive);

/** For the pages with ?page= or ?section=, which are built per visit: only their data is cached. */
export const getCachedArchive = cache(
  unstable_cache(loadArchive, ['pyq-archive'], { revalidate: PYQ_CACHE_SECONDS, tags: [PYQ_CACHE_TAG] })
);
