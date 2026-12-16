import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { authorized } = await verifyAdminRequest({ permission: 'manage_questions', request: req });
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json().catch(() => ({}));
    const questionIds: string[] = Array.isArray(body.questionIds)
      ? body.questionIds.filter((id: any) => typeof id === 'string' && id.trim().length > 0)
      : typeof body.questionId === 'string' && body.questionId.trim().length > 0
      ? [body.questionId.trim()]
      : [];

    if (questionIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'questionId or questionIds is required.', code: 'INVALID_INPUT' },
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabase = getPyqServerSupabase();

    // 1. Check Mock Test references
    const { data: mockRefs } = await supabase
      .from('mock_test_questions')
      .select(`
        question_id,
        test_id,
        test:mock_tests!inner(id, title, status, exam_id)
      `)
      .in('question_id', questionIds);

    // 2. Check Practice Set references
    const { data: practiceRefs } = await supabase
      .from('practice_set_questions')
      .select(`
        question_id,
        practice_set_id,
        practice_set:practice_sets!inner(id, title, status, exam_id)
      `)
      .in('question_id', questionIds);

    // 3. Check PYQ Paper references
    const { data: pyqQuestions } = await supabase
      .from('questions')
      .select(`
        id,
        admin_code,
        pyq_paper_id,
        pyq_paper:pyq_papers(id, title, status, slug)
      `)
      .in('id', questionIds)
      .not('pyq_paper_id', 'is', null);

    // Aggregate dependencies per question
    const dependenciesByQuestion: Record<
      string,
      {
        publishedMockTests: { id: string; title: string }[];
        publishedPracticeSets: { id: string; title: string }[];
        publishedPyqPaper: { id: string; title: string; slug: string } | null;
        hasPublishedDependencies: boolean;
      }
    > = {};

    for (const qId of questionIds) {
      dependenciesByQuestion[qId] = {
        publishedMockTests: [],
        publishedPracticeSets: [],
        publishedPyqPaper: null,
        hasPublishedDependencies: false,
      };
    }

    (mockRefs || []).forEach((ref: any) => {
      if (dependenciesByQuestion[ref.question_id]) {
        const test = ref.test;
        if (test && test.status === 'published') {
          dependenciesByQuestion[ref.question_id].publishedMockTests.push({
            id: test.id,
            title: test.title,
          });
          dependenciesByQuestion[ref.question_id].hasPublishedDependencies = true;
        }
      }
    });

    (practiceRefs || []).forEach((ref: any) => {
      if (dependenciesByQuestion[ref.question_id]) {
        const set = ref.practice_set;
        if (set && set.status === 'published') {
          dependenciesByQuestion[ref.question_id].publishedPracticeSets.push({
            id: set.id,
            title: set.title,
          });
          dependenciesByQuestion[ref.question_id].hasPublishedDependencies = true;
        }
      }
    });

    (pyqQuestions || []).forEach((q: any) => {
      if (dependenciesByQuestion[q.id] && q.pyq_paper && q.pyq_paper.status === 'published') {
        dependenciesByQuestion[q.id].publishedPyqPaper = {
          id: q.pyq_paper.id,
          title: q.pyq_paper.title,
          slug: q.pyq_paper.slug,
        };
        dependenciesByQuestion[q.id].hasPublishedDependencies = true;
      }
    });

    const totalWithPublishedDependencies = Object.values(dependenciesByQuestion).filter(
      (d) => d.hasPublishedDependencies
    ).length;

    return NextResponse.json({
      success: true,
      hasPublishedDependencies: totalWithPublishedDependencies > 0,
      totalWithPublishedDependencies,
      dependencies: dependenciesByQuestion,
    });
  } catch (err: any) {
    console.error('[DependenciesAPI] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Internal error checking dependencies' },
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
