import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AdminPermissionId } from '@/lib/types';
import { QUESTION_CHECKS, applyQuestionCheck, type QuestionCheck } from './questionChecks';
import { applyQuestionFilters, type QuestionFilters } from './questionFilters';

export type QuestionCounts = Record<QuestionCheck | 'all' | 'published', number>;

export interface AdminTask {
  id: string;
  label: string;
  count: number;
  href: string;
  urgent: boolean;
}

export interface ExamContent {
  id: string;
  name: string;
  questions: number;
  mocks: number;
  sets: number;
  papers: number;
}

export interface AdminOverview {
  tasks: AdminTask[];
  exams: ExamContent[] | null;
  week: { tests: number; practiceAnswers: number; newStudents: number; guests: number } | null;
}

type Counted = PromiseLike<{ count: number | null; error: { message: string } | null }>;

/** A failed count is an error, never a reassuring zero. */
async function countOf(query: Counted): Promise<number> {
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function countQuestions(supabase: SupabaseClient, examId?: string | null, filters: QuestionFilters = {}): Promise<QuestionCounts> {
  const base = () => {
    const query = supabase.from('questions').select('id', { count: 'exact', head: true }).neq('status', 'archived');
    return applyQuestionFilters(examId ? query.eq('exam_id', examId) : query, filters);
  };
  const entries = await Promise.all([
    countOf(base()).then((n) => ['all', n] as const),
    countOf(base().eq('status', 'published')).then((n) => ['published', n] as const),
    ...QUESTION_CHECKS.map((c) => countOf(applyQuestionCheck(base(), c.id)).then((n) => [c.id, n] as const)),
  ]);
  return Object.fromEntries(entries) as QuestionCounts;
}

/** What needs doing, what each exam holds and what students did this week, as far as the admin may see it. */
export async function getAdminOverview(supabase: SupabaseClient, can: (permission: AdminPermissionId) => boolean): Promise<AdminOverview> {
  const head = { count: 'exact', head: true } as const;
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const supportTasks = async (): Promise<AdminTask[]> => {
    if (!can('manage_support')) return [];
    const [reports, messages] = await Promise.all([
      countOf(supabase.from('question_reports').select('id', head).in('status', ['open', 'in_progress'])),
      countOf(supabase.from('support_requests').select('id', head).eq('status', 'open')),
    ]);
    return [
      { id: 'reports', label: 'Check mistakes reported by students', count: reports, href: '/admin/support', urgent: true },
      { id: 'messages', label: 'Answer messages from students', count: messages, href: '/admin/support#messages', urgent: false },
    ];
  };

  const questionTasks = async (): Promise<AdminTask[]> => {
    if (!can('manage_questions')) return [];
    const counts = await countQuestions(supabase);
    return QUESTION_CHECKS.map((c) => ({
      id: c.id,
      label: c.task,
      count: counts[c.id],
      // Approving happens on the review page, for those who may open it
      href: c.id === 'in_review' && can('manage_content') ? '/admin/content/review' : `/admin/questions?check=${c.id}`,
      urgent: c.urgent,
    }));
  };

  const testTasks = async (): Promise<AdminTask[]> => {
    if (!can('manage_content')) return [];
    const [live, draftMocks, draftSets, draftPapers] = await Promise.all([
      supabase.from('mock_tests').select('id, mock_test_questions(count)').eq('status', 'published'),
      countOf(supabase.from('mock_tests').select('id', head).eq('status', 'draft')),
      countOf(supabase.from('practice_sets').select('id', head).eq('status', 'draft')),
      countOf(supabase.from('pyq_papers').select('id', head).eq('status', 'draft')),
    ]);
    if (live.error) throw new Error(live.error.message);
    const empty = (live.data || []).filter((m: any) => !m.mock_test_questions?.[0]?.count).length;
    return [
      { id: 'empty_mocks', label: 'Add questions to live mock tests that have none', count: empty, href: '/admin/mock-tests', urgent: true },
      { id: 'draft_papers', label: 'Publish draft PYQ papers', count: draftPapers, href: '/admin/pyqs?status=draft', urgent: false },
      { id: 'draft_mocks', label: 'Finish draft mock tests', count: draftMocks, href: '/admin/mock-tests', urgent: false },
      { id: 'draft_sets', label: 'Finish draft practice sets', count: draftSets, href: '/admin/practice-sets', urgent: false },
    ];
  };

  const examContent = async (): Promise<ExamContent[] | null> => {
    if (!can('manage_questions') && !can('manage_content')) return null;
    const { data, error } = await supabase
      .from('exams')
      .select('id, name, live:questions(count), mocks:mock_tests(count), sets:practice_sets(count), papers:pyq_papers(count)')
      .eq('live.status', 'published')
      .eq('mocks.status', 'published')
      .eq('sets.status', 'published')
      .eq('papers.status', 'published')
      .order('name');
    if (error) throw new Error(error.message);
    const n = (rows: any) => rows?.[0]?.count ?? 0;
    return (data || [])
      .map((e: any) => ({ id: e.id, name: e.name, questions: n(e.live), mocks: n(e.mocks), sets: n(e.sets), papers: n(e.papers) }))
      .sort((a, b) => b.questions - a.questions);
  };

  const lastWeek = async (): Promise<AdminOverview['week']> => {
    if (!can('view_analytics')) return null;
    const [tests, practiceAnswers, newStudents, guests] = await Promise.all([
      countOf(supabase.from('test_attempts').select('id', head).gte('submitted_at', since)),
      countOf(supabase.from('question_attempts').select('id', head).neq('source', 'mock_test').gte('created_at', since)),
      countOf(supabase.from('profiles').select('id', head).eq('is_guest', false).gte('created_at', since)),
      countOf(supabase.from('profiles').select('id', head).eq('is_guest', true).gte('created_at', since)),
    ]);
    return { tests, practiceAnswers, newStudents, guests };
  };

  const [support, questions, tests, exams, week] = await Promise.all([supportTasks(), questionTasks(), testTasks(), examContent(), lastWeek()]);
  const tasks = [...support, ...tests, ...questions].filter((t) => t.count > 0).sort((a, b) => Number(b.urgent) - Number(a.urgent));
  return { tasks, exams, week };
}
