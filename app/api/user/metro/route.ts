import { NextRequest, NextResponse } from 'next/server';
import { LAUNCHED_HUBS } from '@/lib/exams/launchedExams';
import { buildMetroMap } from '@/lib/metro/metroMap';
import type { MetroResponse } from '@/lib/metro/response';
import { getClerkServerSupabase } from '@/lib/supabase/clerkServerClient';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';

export const dynamic = 'force-dynamic';

const PAGE = 1000;
const PAPERS_SHOWN = 8;
const MOCKS_SHOWN = 3;

const refuse = (error: string, status: number) => NextResponse.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });
const one = <T,>(value: T | T[] | null | undefined): T | null => (Array.isArray(value) ? value[0] : value) ?? null;

/** GET ?exam=ssc|upsc|neet: the metro map of one exam with the answers of the signed-in student. */
export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('exam');
  if (!LAUNCHED_HUBS.some((hub) => hub.examSlugs[0] === slug)) return refuse('Unknown exam.', 400);

  const { userId, supabase } = await getClerkServerSupabase();
  const { data: profileId, error: profileError } = userId ? await supabase.rpc('current_user_profile_id') : { data: null, error: null };
  if (profileError || !profileId) return refuse('Please sign in.', 401);

  try {
    // The server's own rights: a student can neither count the questions of a chapter, nor see the
    // chapter of a question that is offline now. Only this student's answers are read.
    const server = getPyqServerSupabase();
    const { data: exam, error: examError } = await server.from('exams').select('id').eq('slug', slug).eq('active', true).maybeSingle();
    if (examError) throw examError;
    if (!exam) return refuse('Unknown exam.', 404);

    const answers = (from: number) =>
      server
        .from('question_attempts')
        .select('is_correct, time_spent_seconds, question:questions!inner(exam_topic_id)', { count: 'exact' })
        .eq('user_id', profileId)
        .eq('question.exam_id', exam.id)
        .order('created_at')
        .order('id')
        .range(from, from + PAGE - 1);

    const [sections, stages, topics, firstAnswers, papers, mocks, ticks, tests] = await Promise.all([
      server.from('exam_sections').select('id, name, slug, stage_id, display_order').eq('exam_id', exam.id).eq('is_active', true),
      server.from('exam_stages').select('id, code, display_order').eq('exam_id', exam.id),
      server
        .from('exam_topics')
        .select('id, name, section_id, parent_topic_id, display_order, section:exam_sections!exam_topics_section_id_fkey!inner(exam_id), questions(count)')
        .eq('section.exam_id', exam.id)
        .eq('is_active', true)
        .eq('questions.status', 'published'),
      answers(0),
      server.from('pyq_papers').select('title, slug, year').eq('exam_id', exam.id).eq('status', 'published').eq('is_archived', false).order('year', { ascending: false }).order('created_at', { ascending: false }).limit(PAPERS_SHOWN),
      server.from('mock_tests').select('id, title, duration_minutes').eq('exam_id', exam.id).eq('status', 'published').order('created_at', { ascending: false }).limit(MOCKS_SHOWN),
      supabase.from('daily_study_plan_tasks').select('task_key').eq('user_id', profileId).eq('task_type', 'chapter').eq('completed', true),
      supabase.from('test_attempts').select('test_id, deadline_at, mock_test:mock_tests(title)').eq('user_id', profileId).eq('status', 'in_progress').order('started_at', { ascending: false }).limit(5),
    ]);
    for (const { error } of [sections, stages, topics, firstAnswers, papers, mocks, ticks, tests]) if (error) throw error;

    const total = firstAnswers.count ?? 0;
    const more = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(total / PAGE) - 1) }, (_, i) => answers((i + 1) * PAGE)));
    for (const { error } of more) if (error) throw error;

    const running = (tests.data ?? []).find((test) => !test.deadline_at || new Date(test.deadline_at).getTime() > Date.now());
    const body: MetroResponse = {
      map: buildMetroMap({
        sections: sections.data ?? [],
        stages: stages.data ?? [],
        topics: (topics.data ?? []).map((topic) => ({ ...topic, questions: one(topic.questions)?.count ?? 0 })),
        answers: [firstAnswers, ...more].flatMap(({ data }) => data ?? []).map((answer) => ({
          topicId: one<{ exam_topic_id: string | null }>(answer.question)?.exam_topic_id ?? null,
          isRight: Boolean(answer.is_correct),
          seconds: Number(answer.time_spent_seconds) || 0,
        })),
        ticked: new Set((ticks.data ?? []).map((tick) => tick.task_key.replace('chapter_', ''))),
        writtenStages: slug === 'upsc' ? ['MAINS'] : [],
      }),
      papers: papers.data ?? [],
      mocks: mocks.data ?? [],
      running: running ? { title: one<{ title: string }>(running.mock_test)?.title ?? 'Mock test', href: `/mock-tests/${running.test_id}/attempt`, deadline: running.deadline_at } : null,
    };
    return NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[metro map] failed:', err);
    return refuse('The map could not be loaded.', 500);
  }
}
