import type { SupabaseClient } from '@supabase/supabase-js';
import { parseQuestionCode } from '../questions/questionCode.ts';
import { ilikeAny } from '../questions/searchFilter.ts';

/** The question bank's filters in the address of a request, apart from exam and status. */
export interface QuestionFilters {
  paperId?: string | null;
  sectionId?: string | null;
  /** The topic and its subtopics. */
  topicIds?: string[] | null;
  difficulty?: string | null;
  /** 'pyq' | 'manual' | 'mock' | 'practice_set' | 'imported' */
  source?: string | null;
  /** A question number (AP11) opens exactly that question, not AP110 or texts that mention it. */
  questionId?: string | null;
  search?: string | null;
}

const chosen = (value: string | null) => (value && value !== 'all' ? value : null);

/** Reads the filters, looking up what a topic or question number stands for. */
export async function readQuestionFilters(supabase: SupabaseClient, params: URLSearchParams): Promise<QuestionFilters> {
  const topicId = chosen(params.get('topicId'));
  const search = params.get('search')?.trim() || null;
  const code = search ? parseQuestionCode(search)?.code : undefined;
  const [subtopics, byCode] = await Promise.all([
    topicId ? supabase.from('exam_topics').select('id').eq('parent_topic_id', topicId) : null,
    code ? supabase.from('questions').select('id').eq('admin_code', code).maybeSingle() : null,
  ]);
  if (subtopics?.error) throw subtopics.error;
  return {
    paperId: params.get('paperId'),
    sectionId: chosen(params.get('sectionId')),
    topicIds: topicId ? [topicId, ...(subtopics?.data || []).map((t) => t.id)] : null,
    difficulty: chosen(params.get('difficulty')),
    source: chosen(params.get('source')),
    questionId: byCode?.data?.id ?? null,
    search,
  };
}

/** Narrows a Supabase query on `questions`. The list and its counts both use this, so they always agree. */
export function applyQuestionFilters<Q extends { eq: any; in: any; or: any; ilike: any }>(query: Q, f: QuestionFilters): Q {
  if (f.paperId) query = query.eq('pyq_paper_id', f.paperId);
  if (f.sectionId) query = query.eq('section_id', f.sectionId);
  if (f.topicIds) query = query.in('exam_topic_id', f.topicIds);
  if (f.difficulty) query = query.eq('difficulty', f.difficulty);
  if (f.source === 'manual') query = query.or('origin_type.eq.manual,origin_type.is.null');
  else if (f.source && ['pyq', 'mock', 'practice_set', 'imported'].includes(f.source)) query = query.eq('origin_type', f.source);
  else if (f.source) query = query.ilike('source', `%${f.source}%`);
  if (f.questionId) query = query.eq('id', f.questionId);
  else if (f.search) {
    query = query.or(ilikeAny(['admin_code', 'question_text', 'question_text_hi', 'explanation', 'explanation_hi'], f.search));
  }
  return query;
}
