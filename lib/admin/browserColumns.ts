import { supabase } from '@/lib/supabase/client';

/**
 * Columns the browser (`authenticated` role) may read on public.questions and
 * public.pyq_papers. Both tables use column-level grants so that admin_code
 * stays hidden from students, which means select('*') — including the implicit
 * RETURNING of insert(...).select() — fails with "permission denied".
 * Admin browser code must list columns explicitly and fetch admin codes via
 * attachAdminCodes(). The correct option and the solution are closed as well: read them
 * with attachAnswers().
 */
export const QUESTION_BROWSER_COLUMNS = [
  'id', 'question_text', 'question_image', 'difficulty',
  'question_type', 'subject_id', 'topic_id', 'exam_id', 'is_pyq', 'year', 'shift', 'marks',
  'negative_marks', 'language', 'source', 'status', 'created_at', 'updated_at', 'section_id',
  'exam_topic_id', 'pyq_paper_id', 'question_number', 'source_page', 'ai_confidence',
  'requires_review', 'created_by', 'updated_by', 'reviewed_by', 'published_by',
  'reviewed_at', 'published_at', 'review_feedback',
  'question_text_hi', 'origin_type', 'job_id',
].join(', ');

export const PYQ_PAPER_BROWSER_COLUMNS = [
  'id', 'exam_id', 'title', 'slug', 'year', 'shift', 'tier', 'language', 'pdf_storage_path',
  'storage_bucket', 'file_size_bytes', 'has_answer_key', 'download_count', 'created_at',
  'updated_at', 'exam_stage_id', 'exam_date', 'total_questions', 'total_marks',
  'duration_minutes', 'status', 'job_id', 'is_archived', 'archived_at',
].join(', ');

/**
 * Adds admin_code to each row (in place and returned) using the admin-only
 * admin_get_admin_codes RPC. Failures are logged and leave rows unchanged, so
 * a missing code never breaks the page.
 */
export async function attachAdminCodes<T extends { id: string; admin_code?: string | null }>(
  table: 'questions' | 'pyq_papers',
  rows: T[] | null | undefined
): Promise<T[]> {
  const list = (rows || []).filter(Boolean);
  const ids = Array.from(new Set(list.map((r) => r.id).filter(Boolean)));
  if (ids.length === 0) return list;
  try {
    const { data, error } = await supabase.rpc('admin_get_admin_codes', { p_table: table, p_ids: ids });
    if (error) throw error;
    const map = new Map<string, string>();
    (data || []).forEach((r: any) => r?.id && r?.admin_code && map.set(r.id, r.admin_code));
    list.forEach((r) => {
      const code = map.get(r.id);
      if (code) r.admin_code = code;
    });
  } catch (err: any) {
    console.warn(`[attachAdminCodes] Could not load admin codes for ${table}:`, err?.message || err);
  }
  return list;
}

/** Adds correct_option and the explanation to question rows (in place and returned). Only works for a verified admin. */
export async function attachAnswers<T extends { id: string }>(rows: Array<T | null | undefined> | null | undefined): Promise<T[]> {
  const list = (rows || []).filter((r): r is T => Boolean(r?.id));
  if (list.length === 0) return list;
  const { data, error } = await supabase.rpc('admin_get_question_answers', { p_ids: Array.from(new Set(list.map((r) => r.id))) });
  if (error) throw error;
  list.forEach((row) => Object.assign(row, data?.[row.id]));
  return list;
}
