'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { overallResult, studyResults, testResults, type SubjectResult, type TestResult, type TopicResult } from '@/lib/dashboard/results';
import { savedItems, type SavedItem } from '@/lib/dashboard/savedItems';
import { launchedHubFor } from '@/lib/exams/launchedExams';
import { getLiveFormLifecycleStatus } from '@/lib/live-forms/liveFormsService';
import { addSolutions } from '@/lib/practice/solutions';
import { supabase } from '@/lib/supabase/client';
import type { Exam, LiveForm } from '@/lib/types';
import { buildDailyPlan, getEffectivePlanDate, wantsJobForms, type PlanTask } from '@/lib/utils/dailyStudyPlan';
import { getPrimaryTargetExam, isUuid } from '@/lib/utils/personalization';
import { fetchRevisionStats } from '@/lib/utils/spacedRevision';

export interface Mistake {
  id: string;
  questionId: string;
  subject: string;
  text: string;
  /** Null when the question was left out. */
  chosen: string | null;
  correct: string | null;
  solution: string | null;
}

export interface Dashboard {
  userId: string;
  exams: Exam[];
  /** The first exam on the student's card. */
  exam: Exam | null;
  planDate: string;
  tasks: PlanTask[];
  /** False while the exam has no questions that students can open. */
  hasQuestions: boolean;
  /** A test that is still running. */
  running: { title: string; href: string; deadline: string | null } | null;
  answered: number;
  percent: number;
  seconds: number;
  subjects: SubjectResult[];
  weak: TopicResult[];
  strong: TopicResult[];
  tests: TestResult[];
  mistakes: Mistake[];
  saved: SavedItem[];
  savedCount: number;
  /** The forms that close next, and how many are open in all. */
  forms: LiveForm[];
  openFormCount: number;
  dueCount: number;
  nextDueAt: string | null;
}

const DAY = 24 * 60 * 60 * 1000;
const SAVED_SHOWN = 8;
const FORMS_SHOWN = 4;
const NONE = { count: 0 };
/** What a ticket of a form shows. The long texts of its page are not needed here. */
const FORM_COLUMNS = 'id, slug, title, organization, category, vacancies, educational_qualification, eligibility, age_min, age_max, application_fee, application_start_date, application_last_date, correction_start_date, correction_last_date, exam_date, official_application_url, status, publication_status';

async function load(userId: string, targetExams: string[]): Promise<Dashboard> {
  const planDate = getEffectivePlanDate();
  const startOfDay = `${planDate}T00:00:00+05:30`;

  const { data: examRows } = await supabase.from('exams').select('*, category:exam_categories(*)').eq('active', true);
  const exams: Exam[] = examRows ?? [];
  const exam = getPrimaryTargetExam(targetExams, exams);
  // An exam that the student typed has no id, so nothing can be stored for it
  const examId = exam && isUuid(exam.id) ? exam.id : null;
  const published = (table: 'questions' | 'pyq_papers' | 'mock_tests') =>
    supabase.from(table).select('id', { count: 'exact', head: true }).eq('exam_id', examId).eq('status', 'published');

  const [attempts, sets, summary, mastery, answers, wrong, bookmarks, article, ticks, quiz, revision, forms, questions, papers, mocks] = await Promise.all([
    supabase.from('test_attempts').select('*, mock_test:mock_tests(title, total_marks, exam:exams(name))').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('practice_set_attempts').select('*, practice_set:practice_sets(title, slug, exam:exams(name))').eq('user_id', userId).order('submitted_at', { ascending: false }),
    supabase.from('user_performance_summary').select('total_questions_attempted, overall_accuracy').eq('user_id', userId).maybeSingle(),
    supabase.from('user_topic_mastery').select('*, topic:topics(id, name), subject:subjects(name)').eq('user_id', userId),
    supabase.from('question_attempts')
      .select('id, is_correct, attempt_id, time_spent_seconds, topic_id, exam_id, created_at, question:questions(section:exam_sections(name), exam_topic:exam_topics(id, name), subject:subjects(name), topic:topics(id, name))')
      .eq('user_id', userId).order('created_at', { ascending: false }).limit(500),
    supabase.from('question_attempts')
      .select('id, selected_option, question:questions(id, question_text, section:exam_sections(name), subject:subjects(name))')
      .eq('user_id', userId).eq('is_correct', false).order('created_at', { ascending: false }).limit(10),
    supabase.from('bookmarks').select('id, content_type, content_id, metadata', { count: 'exact' }).eq('user_id', userId).order('created_at', { ascending: false }).limit(100),
    supabase.from('current_affairs').select('title, slug').eq('status', 'published').order('published_date', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('daily_study_plan_tasks').select('task_key, completed').eq('user_id', userId).eq('plan_date', planDate),
    supabase.from('question_attempts').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('source', 'quiz').gte('created_at', startOfDay),
    fetchRevisionStats(userId),
    supabase.from('live_forms')
      .select(FORM_COLUMNS)
      .not('status', 'in', '("draft","archived")').not('publication_status', 'eq', 'draft').or(`application_last_date.gte.${planDate},correction_last_date.gte.${planDate}`).order('application_last_date'),
    examId ? published('questions') : NONE,
    examId ? published('pyq_papers').eq('is_archived', false) : NONE,
    examId ? published('mock_tests') : NONE,
  ]);
  if (attempts.error) throw new Error(attempts.error.message);

  const attemptRows = attempts.data ?? [];
  const answerRows = answers.data ?? [];
  const openForms = (forms.data ?? []) as unknown as LiveForm[];
  const tests = testResults(attemptRows, sets.data ?? []);
  const results = studyResults(mastery.data ?? [], answerRows);
  const running = attemptRows.find((a) => a.status === 'in_progress' && (!a.deadline_at || new Date(a.deadline_at).getTime() > Date.now()));

  // Questions that were taken off the website are not readable any more. One that went wrong twice is listed once
  const wrongRows = (wrong.data ?? []).filter((row: any, i, all: any[]) => row.question && all.findIndex((other) => other.question?.id === row.question.id) === i);
  const solved = new Map((await addSolutions(wrongRows.map((row: any) => row.question))).map((q: any) => [q.id, q]));

  const closing = openForms.filter((form) => getLiveFormLifecycleStatus(form).isClosingSoon);
  const toApply = wantsJobForms(exam) ? openForms.filter((form) => getLiveFormLifecycleStatus(form).isOpen) : [];
  const savedIds = new Set((bookmarks.data ?? []).map((b) => b.content_id));
  const weakTopic = results.weak.find((topic) => !topic.examId || topic.examId === examId) ?? null;
  const wasToday = (row: { created_at: string }) => new Date(row.created_at).getTime() >= new Date(startOfDay).getTime();
  const ownSeconds = answerRows.reduce((sum, a) => sum + (a.attempt_id ? 0 : Number(a.time_spent_seconds) || 0), 0);

  return {
    userId,
    exams,
    exam,
    planDate,
    tasks: buildDailyPlan({
      date: planDate,
      exam: exam && { name: launchedHubFor(exam)?.name ?? exam.name, slug: exam.slug },
      open: { questions: questions.count ?? 0, papers: papers.count ?? 0, mocks: mocks.count ?? 0 },
      answeredToday: answerRows.filter(wasToday).length,
      dueCount: revision.dueTodayCount,
      weakTopic,
      mistakeCount: wrongRows.length,
      hadMockThisWeek: tests.some((t) => t.kind === 'mock' && Date.now() - new Date(t.date).getTime() < 7 * DAY),
      article: article.data ?? null,
      didQuizToday: (quiz.count ?? 0) > 0,
      closingForms: closing.length,
      savedClosing: closing.filter((form) => savedIds.has(form.id)).map((form) => ({ title: form.title, daysLeft: getLiveFormLifecycleStatus(form).daysRemaining })),
      doneIds: new Set((ticks.data ?? []).filter((t) => t.completed).map((t) => t.task_key)),
    }),
    hasQuestions: (questions.count ?? 0) > 0,
    running: running ? { title: running.mock_test?.title || 'Mock test', href: `/mock-tests/${running.test_id}/attempt`, deadline: running.deadline_at } : null,
    ...overallResult(summary.data, answerRows),
    seconds: ownSeconds + tests.reduce((sum, t) => sum + (t.kind === 'mock' ? t.seconds : 0), 0),
    ...results,
    tests,
    mistakes: wrongRows.map((row: any): Mistake => {
      const question = solved.get(row.question.id) ?? row.question;
      return {
        id: row.id,
        questionId: question.id,
        subject: question.section?.name || question.subject?.name || 'General',
        text: question.question_text || '',
        chosen: row.selected_option?.trim() || null,
        correct: question.correct_option || null,
        solution: question.explanation || null,
      };
    }),
    saved: savedItems(bookmarks.data ?? [], openForms).slice(0, SAVED_SHOWN),
    savedCount: bookmarks.count ?? bookmarks.data?.length ?? 0,
    forms: toApply.slice(0, FORMS_SHOWN),
    openFormCount: toApply.length,
    dueCount: revision.dueTodayCount,
    nextDueAt: revision.nextDueAt,
  };
}

/** Everything the dashboard shows. While it loads again, the last result stays on the screen. */
export function useDashboard(userId: string | undefined, targetExams: string[]) {
  const [loaded, setData] = useState<Dashboard | null>(null);
  // Never the results of the student who was signed in before
  const data = loaded?.userId === userId ? loaded : null;
  const [hasFailed, setHasFailed] = useState(false);
  const run = useRef(0);
  const targets = targetExams.join('|');

  const reload = useCallback(async () => {
    if (!userId) return;
    const current = ++run.current;
    setHasFailed(false);
    try {
      const next = await load(userId, targets ? targets.split('|') : []);
      if (run.current === current) setData(next);
    } catch (err) {
      console.error('The dashboard could not be loaded:', err);
      if (run.current === current) setHasFailed(true);
    }
  }, [userId, targets]);

  useEffect(() => { reload(); }, [reload]);

  /** Ticks a task, or takes the tick off. The bubble goes back when it could not be stored. */
  const toggleTask = async (task: PlanTask) => {
    if (!data || !userId) return;
    const mark = (isDone: boolean) => setData((d) => d && { ...d, tasks: d.tasks.map((t) => (t.id === task.id ? { ...t, isDone } : t)) });
    mark(!task.isDone);
    const { error } = await supabase.from('daily_study_plan_tasks').upsert(
      { user_id: userId, plan_date: data.planDate, task_key: task.id, task_type: task.kind, completed: !task.isDone, completed_at: task.isDone ? null : new Date().toISOString() },
      { onConflict: 'user_id,plan_date,task_key' }
    );
    if (error) mark(task.isDone);
  };

  return { data, hasFailed, reload, toggleTask };
}
