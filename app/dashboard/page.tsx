'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Flame, 
  Award, 
  Target, 
  Clock, 
  BarChart3, 
  BookOpen, 
  Bookmark, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  ChevronRight, 
  Play, 
  Zap, 
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { addSolutions } from '@/lib/practice/solutions';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';
import { formatDate } from '@/lib/utils/formatters';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { Exam } from '@/lib/types';
import { resolveTargetExams, getPrimaryTargetExam, formatTargetExamsLabel } from '@/lib/utils/personalization';
import { TodaysTargetCard } from '@/components/dashboard/TodaysTargetCard';
import { generateDailyStudyPlan, getEffectivePlanDate, DailyStudyPlan } from '@/lib/utils/dailyStudyPlan';
import { fetchRevisionStats, RevisionStats } from '@/lib/utils/spacedRevision';

interface SubjectStat {
  subject_name: string;
  total_attempted: number;
  correct: number;
  accuracy: number;
  is_weak: boolean;
}

interface TopicStat {
  topic_id?: string;
  topic_name: string;
  subject_name: string;
  incorrect_count: number;
  accuracy: number;
}

export default function StudentDashboardPage() {
  const { profile, user, loading: authLoading, setIsProfileModalOpen } = useAuth();
  
  // Real Data States from Supabase
  const [allExams, setAllExams] = useState<Exam[]>([]);
  const [completedAttempts, setCompletedAttempts] = useState<any[]>([]);
  const [practiceSetCount, setPracticeSetCount] = useState<number>(0);
  const [mockTestCount, setMockTestCount] = useState<number>(0);
  const [activeAttempt, setActiveAttempt] = useState<any | null>(null);
  const [questionAttempts, setQuestionAttempts] = useState<any[]>([]);
  const [incorrectAnswers, setIncorrectAnswers] = useState<any[]>([]);
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [dailyStudyPlan, setDailyStudyPlan] = useState<DailyStudyPlan | null>(null);
  const [revisionStats, setRevisionStats] = useState<RevisionStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Computed Real Diagnostics (Defaults strictly 0 / empty for zero-activity accounts)
  const [subjectStats, setSubjectStats] = useState<SubjectStat[]>([]);
  const [weakTopics, setWeakTopics] = useState<TopicStat[]>([]);
  const [strongTopics, setStrongTopics] = useState<TopicStat[]>([]);
  const [totalQuestionsAttempted, setTotalQuestionsAttempted] = useState<number>(0);
  const [pyqsCompletedCount, setPyqsCompletedCount] = useState<number>(0);
  const [overallAccuracy, setOverallAccuracy] = useState<number>(0);
  const [averageScore, setAverageScore] = useState<number>(0);
  const [totalTimeSpentSeconds, setTotalTimeSpentSeconds] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(0);

  // UI Active Sub-Tabs: 'mistakes' vs 'bookmarks'
  const [activeReviewTab, setActiveReviewTab] = useState<'mistakes' | 'bookmarks'>('mistakes');

  useEffect(() => {
    if (!authLoading) {
      if (profile?.id) {
        loadStudentDashboardData(profile.id);
      } else {
        setLoading(false);
      }
    }
  }, [profile?.id, authLoading]);

  const loadStudentDashboardData = async (userId: string) => {
    setLoading(true);
    setError(null);

    try {
      // 0. Fetch active exams for ID resolution
      const { data: examsData } = await supabase
        .from('exams')
        .select('*, category:exam_categories(*)')
        .eq('active', true);
      if (examsData) setAllExams(examsData);

      // 1. Fetch ALL Test Attempts + Practice Set Attempts for current authenticated user
      const [attemptsRes, practiceSetAttemptsRes] = await Promise.all([
        supabase
          .from('test_attempts')
          .select('*, mock_test:mock_tests(*, exam:exams(*))')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('practice_set_attempts')
          .select('*, practice_set:practice_sets(id, title, slug, total_marks, exam:exams(name, slug))')
          .eq('user_id', userId)
          .order('submitted_at', { ascending: false }),
      ]);

      if (attemptsRes.error) throw new Error(attemptsRes.error.message);
      const allUserAttempts = attemptsRes.data || [];
      const practiceAttemptsRaw = practiceSetAttemptsRes.error ? [] : (practiceSetAttemptsRes.data || []);

      // Separate in-progress and submitted mock test attempts (excluding expired in-progress)
      const inProgress = allUserAttempts.find((a) => {
        if (a.status !== 'in_progress') return false;
        if (a.deadline_at && new Date(a.deadline_at).getTime() <= Date.now()) return false;
        return true;
      });
      setActiveAttempt(inProgress || null);

      const submittedMockAttempts = allUserAttempts
        .filter((a) => a.status === 'submitted' || a.status === 'timed_out')
        .map((a) => ({
          ...a,
          session_type: 'mock' as const,
          display_title: a.mock_test?.title || 'All India Live Mock Test',
          display_exam: a.mock_test?.exam?.name || null,
          display_date: a.submitted_at || a.created_at,
          result_href: `/mock-tests/${a.test_id}/result/${a.id}`,
          action_label: 'View Analytics',
        }));

      const normalizedPracticeAttempts = practiceAttemptsRaw.map((p: any) => ({
        ...p,
        session_type: 'practice_set' as const,
        display_title: p.practice_set?.title || 'Practice Set',
        display_exam: p.practice_set?.exam?.name || null,
        display_date: p.submitted_at || p.created_at,
        result_href: `/practice-sets/${p.practice_set?.slug || p.practice_set_id}`,
        action_label: 'Re-attempt Set',
      }));

      const mergedCompleted = [...submittedMockAttempts, ...normalizedPracticeAttempts].sort(
        (a, b) => new Date(b.display_date).getTime() - new Date(a.display_date).getTime()
      );
      setMockTestCount(submittedMockAttempts.length);
      setPracticeSetCount(normalizedPracticeAttempts.length);
      setCompletedAttempts(mergedCompleted);

      const planDate = getEffectivePlanDate();
      const startOfTodayIST = `${planDate}T00:00:00+05:30`;

      // 2. Fetch User Performance Summary, Topic Mastery, Question Attempts, Mistakes, Bookmarks, and Daily Plan inputs in parallel
      const [summaryRes, masteryRes, allQaRes, mistakesRes, bmsRes, caRes, persistedTasksRes, todayQuizRes, revStats] = await Promise.all([
        supabase.from('user_performance_summary').select('*').eq('user_id', userId).maybeSingle(),
        supabase.from('user_topic_mastery').select('*, topic:topics(id, name), subject:subjects(name)').eq('user_id', userId),
        supabase.from('question_attempts')
          .select(`
            id,
            is_correct,
            source,
            attempt_id,
            time_spent_seconds,
            topic_id,
            created_at,
            question:questions(
              id,
              section:exam_sections(id, name),
              exam_topic:exam_topics(id, name),
              subject:subjects(id, name),
              topic:topics(id, name)
            )
          `)
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(500),
        supabase.from('question_attempts')
          .select(`
            id,
            user_id,
            question_id,
            selected_option,
            is_correct,
            time_spent_seconds,
            created_at,
            question:questions(
              id,
              question_number,
              question_text,
              question_text_hi,
              question_image,
              difficulty,
              subject:subjects(id, name, slug),
              topic:topics(id, name, slug),
              exam:exams(id, name, slug)
            )
          `)
          .eq('user_id', userId)
          .eq('is_correct', false)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase.from('bookmarks')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(8),
        supabase.from('current_affairs')
          .select('id, title, slug, published_date')
          .eq('status', 'published')
          .order('published_date', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.from('daily_study_plan_tasks')
          .select('task_key, completed')
          .eq('user_id', userId)
          .eq('plan_date', planDate),
        supabase.from('question_attempts')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('source', 'quiz')
          .gte('created_at', startOfTodayIST),
        fetchRevisionStats(userId),
      ]);

      setRevisionStats(revStats);

      const summaryData = summaryRes.data;
      const masteryList = masteryRes.data || [];
      const allQaRows = allQaRes.data || [];
      setQuestionAttempts(allQaRows);
      const mistakes: any[] = mistakesRes.data || [];
      const solved = new Map((await addSolutions(mistakes.map((m) => m.question).filter(Boolean))).map((q: any) => [q.id, q]));
      const wrongAnswers = mistakes.map((m) => ({ ...m, question: solved.get(m.question?.id) || m.question }));
      const bmsList = bmsRes.data || [];

      setIncorrectAnswers(wrongAnswers);
      setBookmarks(bmsList);

      const persistedCompletedKeys = new Set<string>();
      (persistedTasksRes.data || []).forEach((t: any) => {
        if (t.completed) persistedCompletedKeys.add(t.task_key);
      });

      const hasCompletedQuizToday = (todayQuizRes.count || 0) > 0;

      // PYQ attempts count across practice + sets
      setPyqsCompletedCount(allQaRows.filter((qa: any) => qa.source === 'pyq').length);

      // 3. Compute Metrics from authoritative performance summary (fallback to live rows if stale)
      const standaloneQa = allQaRows.filter((qa: any) => !qa.attempt_id);
      const liveAttemptedFallback = standaloneQa.length;
      const liveCorrectFallback = standaloneQa.filter((qa: any) => qa.is_correct).length;
      if (summaryData && (summaryData.total_questions_attempted || 0) > 0) {
        setTotalQuestionsAttempted(summaryData.total_questions_attempted || 0);
        setOverallAccuracy(Math.round(summaryData.overall_accuracy || 0));
        setAverageScore(Math.round(Number(summaryData.average_score || 0) * 10) / 10);
        setBestScore(Math.round(Number(summaryData.highest_score || 0) * 10) / 10);
      } else if (liveAttemptedFallback > 0 || mergedCompleted.length > 0) {
        setTotalQuestionsAttempted(liveAttemptedFallback);
        setOverallAccuracy(
          liveAttemptedFallback > 0 ? Math.round((liveCorrectFallback / liveAttemptedFallback) * 100) : 0
        );
        const scores = mergedCompleted.map((m) => Number(m.score || 0));
        setAverageScore(
          scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : 0
        );
        setBestScore(scores.length > 0 ? Math.round(Math.max(...scores) * 10) / 10 : 0);
      } else {
        setTotalQuestionsAttempted(0);
        setOverallAccuracy(0);
        setAverageScore(0);
        setBestScore(0);
      }

      // Subject stats & Topic diagnostics derived from user_topic_mastery + new taxonomy question_attempts
      const subjectMap: Record<string, { name: string; total: number; correct: number }> = {};
      const topicMap: Record<string, { topic_id?: string; topic_name: string; subject_name: string; total: number; correct: number; incorrect: number }> = {};

      masteryList.forEach((m: any) => {
        const sName = m.subject?.name || 'General';
        if (!subjectMap[sName]) {
          subjectMap[sName] = { name: sName, total: 0, correct: 0 };
        }
        subjectMap[sName].total += m.total_attempts || 0;
        subjectMap[sName].correct += m.correct_attempts || 0;

        const tKey = String(m.topic?.id || m.topic_id || m.topic?.name || 'General Topic');
        topicMap[tKey] = {
          topic_id: m.topic?.id || m.topic_id,
          topic_name: m.topic?.name || 'General Topic',
          subject_name: sName,
          total: m.total_attempts || 0,
          correct: m.correct_attempts || 0,
          incorrect: m.incorrect_attempts || 0,
        };
      });

      // Include attempts classified under new taxonomy (section_id / exam_topic_id) where legacy topic_id is NULL
      allQaRows.forEach((qa: any) => {
        if (qa.topic_id) return;
        const qObj = Array.isArray(qa.question) ? qa.question[0] : qa.question;
        const sec = Array.isArray(qObj?.section) ? qObj.section[0] : qObj?.section;
        const sub = Array.isArray(qObj?.subject) ? qObj.subject[0] : qObj?.subject;
        const exTop = Array.isArray(qObj?.exam_topic) ? qObj.exam_topic[0] : qObj?.exam_topic;
        const legTop = Array.isArray(qObj?.topic) ? qObj.topic[0] : qObj?.topic;

        const sName = sec?.name || sub?.name || 'General';
        if (!subjectMap[sName]) {
          subjectMap[sName] = { name: sName, total: 0, correct: 0 };
        }
        subjectMap[sName].total += 1;
        if (qa.is_correct) subjectMap[sName].correct += 1;

        const tName = exTop?.name || legTop?.name;
        if (tName) {
          const tKey = String(exTop?.id || legTop?.id || tName);
          if (!topicMap[tKey]) {
            topicMap[tKey] = {
              topic_id: exTop?.id || legTop?.id,
              topic_name: tName,
              subject_name: sName,
              total: 0,
              correct: 0,
              incorrect: 0,
            };
          }
          topicMap[tKey].total += 1;
          if (qa.is_correct) topicMap[tKey].correct += 1;
          else topicMap[tKey].incorrect += 1;
        }
      });

      const computedWeakTopics: TopicStat[] = [];
      const computedStrongTopics: TopicStat[] = [];
      Object.values(topicMap).forEach((t) => {
        const tAcc = t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0;
        const tObj: TopicStat = {
          topic_id: t.topic_id,
          topic_name: t.topic_name,
          subject_name: t.subject_name,
          incorrect_count: t.incorrect,
          accuracy: tAcc,
        };
        if (tAcc < 65 && t.incorrect > 0) {
          computedWeakTopics.push(tObj);
        } else if (tAcc >= 75 && t.total > 0) {
          computedStrongTopics.push(tObj);
        }
      });

      computedWeakTopics.sort((a, b) => b.incorrect_count - a.incorrect_count);
      computedStrongTopics.sort((a, b) => b.accuracy - a.accuracy);

      setWeakTopics(computedWeakTopics.slice(0, 5));
      setStrongTopics(computedStrongTopics.slice(0, 5));

      // 4. Construct Deterministic Personalized Daily Study Plan ("Today's Target")
      const plan = generateDailyStudyPlan({
        profile,
        allExams: examsData || allExams,
        activeAttempt: inProgress || null,
        weakTopics: computedWeakTopics,
        recentMistakesCount: wrongAnswers.length,
        dueRevisionQuestionsCount: revStats.dueTodayCount,
        repeatedMistakesCount: revStats.repeatedMistakesCount,
        latestCurrentAffairs: caRes.data || null,
        todayQuizAvailable: true,
        persistedCompletedTaskKeys: persistedCompletedKeys,
        hasCompletedQuizToday,
      });
      setDailyStudyPlan(plan);

      if (Object.keys(subjectMap).length > 0) {
        const computedSubjs: SubjectStat[] = Object.values(subjectMap).map((s) => {
          const acc = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
          return {
            subject_name: s.name,
            total_attempted: s.total,
            correct: s.correct,
            accuracy: acc,
            is_weak: acc < 65,
          };
        });
        setSubjectStats(computedSubjs);
      } else {
        setSubjectStats([]);
      }

      // Combine completed mock test duration + standalone practice/PYQ/drill duration (attempt_id IS NULL avoids double-counting)
      const mockTimeSec = submittedMockAttempts.reduce(
        (acc, curr) => acc + (Number(curr.time_taken_seconds) || 0),
        0
      );
      const practiceTimeSec = standaloneQa.reduce(
        (acc: number, curr: any) => acc + (Number(curr.time_spent_seconds) || 0),
        0
      );
      setTotalTimeSpentSeconds(mockTimeSec + practiceTimeSec);

    } catch (err: any) {
      console.error('Dashboard data load error:', err);
      setError(err?.message || 'Unable to connect to performance service');
    } finally {
      setLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  // Real Score Progression Trend Data (Empty array when zero tests/sets)
  const scoreTrendData = completedAttempts
    .slice()
    .reverse()
    .map((a, idx) => ({
      name: a.session_type === 'practice_set' ? `Set ${idx + 1}` : `Test ${idx + 1}`,
      score: Number(a.score || 0),
      accuracy: Number(a.accuracy || 0),
      title: a.display_title || `Attempt ${idx + 1}`,
    }));

  const formatDurationCompact = (totalSec: number) => {
    const safe = Math.max(0, Math.round(totalSec));
    if (safe === 0) return '0 Mins';
    if (safe < 60) return `${safe} Secs`;
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    if (mins >= 60) {
      const hrs = Math.floor(mins / 60);
      const remMins = mins % 60;
      return `${hrs}h ${remMins}m`;
    }
    return secs > 0 ? `${mins}m ${secs}s` : `${mins} Mins`;
  };

  const resolvedTargetExams = resolveTargetExams(profile?.target_exams, allExams);
  const primaryTargetExam = getPrimaryTargetExam(profile?.target_exams, allExams);
  const targetExamLabel = primaryTargetExam?.name || formatTargetExamsLabel(profile?.target_exams, allExams);
  const userStreak = profile?.streak_count || 0;
  const isNewUser =
    completedAttempts.length === 0 &&
    totalQuestionsAttempted === 0 &&
    incorrectAnswers.length === 0 &&
    bookmarks.length === 0 &&
    !activeAttempt;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4 py-24">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-bold text-slate-500">Verifying session...</p>
      </div>
    );
  }

  if (!profile?.id && !user?.id) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="clay-card max-w-md w-full p-8 bg-white border border-slate-200 rounded-3xl text-center space-y-6 shadow-xl">
          <div className="w-16 h-16 rounded-3xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto shadow-inner">
            <BarChart3 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-slate-900">Student Dashboard</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Sign in to view your verified performance analytics, strong & weak topic diagnostics, CBT attempt histories, and personalized recommendations.
            </p>
          </div>
          <div className="space-y-3 pt-2">
            <Link
              href="/auth/login?redirect=/dashboard"
              className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-md shadow-brand-600/30"
            >
              <span>Sign In to Dashboard</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
            <Link
              href="/auth/signup?redirect=/dashboard"
              className="w-full py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center space-x-2 transition-all"
            >
              <span>Create Free Account</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4 py-24">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-bold text-slate-500">Loading your verified performance analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 bg-white border border-rose-200 rounded-3xl text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-black text-slate-900">Unable to load performance data</h3>
            <p className="text-xs text-slate-500">{error}</p>
          </div>
          <button
            onClick={() => profile?.id && loadStudentDashboardData(profile.id)}
            className="px-6 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-md transition-all inline-flex items-center space-x-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry Loading</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* 1. HERO GREETING & STUDY STREAK BANNER */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 text-white">
        <div aria-hidden className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-saffron-500/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-indigo-400/20 blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-6 sm:pt-8 sm:pb-10 space-y-4 sm:space-y-5">
          <nav aria-label="Breadcrumb" className="hidden sm:flex items-center space-x-2 text-xs text-indigo-200">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-indigo-300/70" />
            <span className="text-white font-semibold">My dashboard</span>
          </nav>

          <div className="flex items-start sm:items-center justify-between gap-4">
            <div className="min-w-0 space-y-1.5 sm:space-y-2">
              <h1 className="font-display text-xl sm:text-4xl font-black tracking-tight leading-tight">
                {getGreeting()}, {(profile?.name || 'Aspirant').split(' ')[0]} 👋
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 font-semibold text-indigo-100">
                  <Target className="w-3.5 h-3.5 text-saffron-300" />
                  <span className="truncate max-w-[180px] sm:max-w-none">{targetExamLabel}</span>
                </span>
                <button
                  onClick={() => setIsProfileModalOpen(true)}
                  className="rounded-full px-3 py-1 font-bold text-saffron-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title="Update target exam"
                >
                  Change exam
                </button>
              </div>
            </div>

            {/* Streak Counter */}
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 rounded-2xl bg-white/10 border border-white/15 px-3 py-2 sm:px-4 sm:py-3 backdrop-blur">
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-saffron-500 text-slate-950 flex items-center justify-center shadow-md shadow-saffron-500/30">
                <Flame className="w-5 h-5 sm:w-6 sm:h-6 fill-slate-950" />
              </div>
              <div className="leading-tight">
                <span className="text-[10px] uppercase font-bold text-indigo-200 block tracking-wider">Streak</span>
                <span className="text-lg sm:text-2xl font-black">
                  {userStreak} {userStreak === 1 ? 'day' : 'days'}
                </span>
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap sm:gap-3 pt-1">
            {[
              { href: '/pyqs/practice', label: 'Practice', Icon: BookOpen },
              { href: '/mock-tests', label: 'Mock tests', Icon: Clock },
              { href: '/revision', label: 'Revision', Icon: Zap },
              { href: '/live-forms', label: 'Live forms', Icon: Award },
            ].map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 px-2 py-2.5 sm:px-4 sm:py-2 text-[11px] sm:text-sm font-bold text-white transition-colors"
              >
                <Icon className="w-4 h-4 text-saffron-300" />
                <span className="truncate">{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 2. MAIN DASHBOARD CONTENT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8 space-y-5 sm:space-y-8">
        
        {/* 1. TODAY'S TARGET — PERSONALIZED DAILY STUDY PLAN */}
        {dailyStudyPlan && (
          <TodaysTargetCard
            plan={dailyStudyPlan}
            userId={profile?.id}
          />
        )}

        {/* 2. SPACED REVISION SUMMARY WIDGET */}
        {revisionStats && (
          <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center space-x-3.5">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center font-black text-lg shrink-0">
                🧠
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                  <h3 className="text-sm font-bold text-slate-900">
                    {revisionStats.dueTodayCount > 0
                      ? `${revisionStats.dueTodayCount} Questions Due for Revision`
                      : "You're caught up on revision"}
                  </h3>
                  {revisionStats.dueTodayCount > 0 && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                      Active Recall
                    </span>
                  )}
                  {revisionStats.repeatedMistakesCount > 0 && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      {revisionStats.repeatedMistakesCount} repeated mistakes
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {revisionStats.dueTodayCount > 0
                    ? 'Strengthen memory pathways before they decay using spaced intervals (1d → 3d → 7d → 14d → 30d).'
                    : revisionStats.nextDueAt
                    ? `Next spaced revision scheduled for ${new Date(revisionStats.nextDueAt).toLocaleDateString()}.`
                    : 'Take tests and drills to automatically track mistake items in your spaced revision cycle.'}
                </p>
              </div>
            </div>

            <Link
              href="/revision"
              className="inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-sm transition-all shrink-0"
            >
              <span>{revisionStats.dueTodayCount > 0 ? 'Start Revision' : 'Open Revision Center'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Active In-Progress Banner */}
        {activeAttempt && (
          <div className="p-6 rounded-3xl bg-brand-50 border border-brand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-brand-800 uppercase">
                <Clock className="w-4 h-4 text-brand-600 animate-spin" />
                <span>In-Progress Examination</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">{activeAttempt.mock_test?.title || 'Active Mock Test'}</h3>
              <p className="text-xs text-slate-600">You have an unfinished test session. Pick up right where you left off.</p>
            </div>

            <Link
              href={`/mock-tests/${activeAttempt.test_id}/attempt`}
              className="px-6 py-3 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-2 shrink-0 transition-all text-center justify-center"
            >
              <Play className="w-4 h-4" />
              <span>Resume Test Now</span>
            </Link>
          </div>
        )}

        {/* New users: one starter panel instead of a wall of empty analytics */}
        {isNewUser && (
          <div className="rounded-3xl bg-white border border-slate-200 shadow-2xs p-4 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1 mb-4 sm:mb-6">
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-brand-600">Get started</span>
                <h2 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight">Three steps to your first report card</h2>
              </div>
              <p className="text-xs text-slate-500 sm:max-w-xs sm:text-right">
                Your accuracy, weak topics and score trend appear here after your first attempt.
              </p>
            </div>
            <ol className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
              {[
                { n: '1', title: 'Today\'s 10 questions', body: 'Your weak topics and earlier mistakes first.', href: '/pyqs/practice?mode=today', cta: 'Start practice', Icon: BookOpen, tone: 'bg-brand-50 text-brand-700' },
                { n: '2', title: 'Take a mock test', body: 'Real CBT timer and negative marking, then a full analysis.', href: '/mock-tests', cta: 'Browse mocks', Icon: Clock, tone: 'bg-saffron-50 text-saffron-700' },
                { n: '3', title: 'Revise your mistakes', body: 'Wrong answers come back on a spaced schedule so they stick.', href: '/revision', cta: 'Open revision', Icon: Zap, tone: 'bg-emerald-50 text-emerald-700' },
              ].map(({ n, title, body, href, cta, Icon, tone }) => (
                <li key={n}>
                  <Link href={href} className="group flex md:flex-col gap-3 h-full rounded-2xl border border-slate-200 hover:border-brand-300 hover:shadow-sm p-3.5 sm:p-5 transition-all">
                    <div className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${tone}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5 md:space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Step {n}</p>
                      <h3 className="text-sm sm:text-base font-black text-slate-900">{title}</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">{body}</p>
                      <span className="inline-flex items-center gap-1 pt-1 text-xs font-bold text-brand-600 group-hover:gap-1.5 transition-all">
                        {cta} <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        )}

        {!isNewUser && (<>
        {/* 3. KEY PERFORMANCE METRICS GRID (5 REAL CARDS) */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-5">
          
          {/* Card 1: Tests Attempted */}
          <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5 sm:space-y-2">
            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Tests Attempted</span>
            <div className="text-xl sm:text-2xl font-black text-slate-900">
              {completedAttempts.length} {completedAttempts.length === 1 ? 'Test' : 'Tests'}
            </div>
            <span className="text-[10px] text-slate-400 font-medium">
              {completedAttempts.length > 0
                ? [
                    mockTestCount > 0 ? `${mockTestCount} ${mockTestCount === 1 ? 'Mock' : 'Mocks'}` : null,
                    practiceSetCount > 0 ? `${practiceSetCount} Practice ${practiceSetCount === 1 ? 'Set' : 'Sets'}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : 'No tests completed yet'}
            </span>
          </div>

          {/* Card 2: Questions Solved */}
          <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5 sm:space-y-2">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Questions Solved</span>
            <div className="text-xl sm:text-2xl font-black text-slate-900">
              {totalQuestionsAttempted} Qs
            </div>
            <span className="text-[10px] text-indigo-700 font-semibold">
              {totalQuestionsAttempted > 0 ? `${pyqsCompletedCount} Verified PYQs` : 'Start practicing'}
            </span>
          </div>

          {/* Card 3: Overall Accuracy */}
          <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5 sm:space-y-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Overall Accuracy</span>
            <div className="text-xl sm:text-2xl font-black text-emerald-600">
              {overallAccuracy}%
            </div>
            <span className="text-[10px] text-emerald-700 font-semibold">
              {totalQuestionsAttempted > 0 ? 'Across all attempts' : 'No attempts yet'}
            </span>
          </div>

          {/* Card 4: Average Score */}
          <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5 sm:space-y-2">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Average Score</span>
            <div className="text-xl sm:text-2xl font-black text-slate-900">
              {averageScore}M
            </div>
            <span className="text-[10px] text-amber-700 font-semibold">
              {completedAttempts.length > 0 ? `Best: ${bestScore}M` : 'No completed tests'}
            </span>
          </div>

          {/* Card 5: Total Time Spent */}
          <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5 sm:space-y-2 col-span-2 lg:col-span-1">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Time Spent</span>
            <div className="text-xl sm:text-2xl font-black text-slate-900">
              {formatDurationCompact(totalTimeSpentSeconds)}
            </div>
            <span className="text-[10px] text-purple-700 font-semibold">
              {totalTimeSpentSeconds > 0 ? 'Mocks & practice synced' : 'No practice activity yet'}
            </span>
          </div>

        </div>

        {/* 4. PERFORMANCE CHARTS & SUBJECT RADAR */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Score Trend Line Chart */}
          <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-5">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-brand-600" />
                <span>Score & Accuracy Progression</span>
              </h3>
              <p className="text-xs text-slate-500">Track improvement trends across your recent attempts</p>
            </div>

            {scoreTrendData.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={scoreTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px' }}
                    />
                    <Line type="monotone" dataKey="score" stroke="#4f46e5" strokeWidth={3} dot={{ r: 4 }} name="Score (Marks)" />
                    <Line type="monotone" dataKey="accuracy" stroke="#10b981" strokeWidth={2} strokeDasharray="4 4" name="Accuracy %" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 w-full flex flex-col items-center justify-center text-center p-6 bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div className="space-y-1 max-w-sm">
                  <h4 className="text-sm font-bold text-slate-800">Your performance journey starts here</h4>
                  <p className="text-xs text-slate-500">
                    Take your first CBT mock test to unlock live score progression charts and national percentile analytics.
                  </p>
                </div>
                <Link
                  href="/mock-tests"
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-sm transition-all"
                >
                  Take Your First Test
                </Link>
              </div>
            )}
          </div>

          {/* Subject Accuracy Breakdown */}
          <div className="lg:col-span-5 p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-5 flex flex-col justify-between">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-purple-600" />
                <span>Subject Accuracy Breakdown</span>
              </h3>
              <p className="text-xs text-slate-500">Real performance calculated from submitted questions</p>
            </div>

            {subjectStats.length > 0 ? (
              <div className="space-y-3.5">
                {subjectStats.map((subj) => (
                  <div key={subj.subject_name} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-slate-800">{subj.subject_name}</span>
                      <span className={subj.accuracy >= 70 ? 'text-emerald-600' : 'text-rose-600'}>
                        {subj.accuracy}% ({subj.correct}/{subj.total_attempted}) {subj.is_weak && '• Weak Area'}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          subj.accuracy >= 75 ? 'bg-emerald-500' : subj.accuracy >= 65 ? 'bg-indigo-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${subj.accuracy}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 flex flex-col items-center justify-center text-center space-y-3 bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl p-6">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div className="space-y-1 max-w-xs">
                  <h4 className="text-xs font-bold text-slate-800">No subject attempts recorded</h4>
                  <p className="text-[11px] text-slate-500">
                    Solve practice questions or mock sets to generate granular subject accuracy diagnostics.
                  </p>
                </div>
                <Link
                  href="/pyqs/practice"
                  className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-sm transition-all"
                >
                  Start Practicing
                </Link>
              </div>
            )}

            <Link
              href="/pyqs/practice"
              className="pt-2 text-xs text-brand-600 font-bold hover:underline inline-flex items-center space-x-1"
            >
              <span>Practice Subject-Wise Question Sets</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>

        {/* 5. MY WEAK AREAS & STRONG TOPICS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Card 1: My Weak Areas */}
          <div className="p-6 sm:p-7 rounded-3xl bg-rose-50/60 border border-rose-200 space-y-5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-rose-950 font-black text-sm">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                  <span>My Weak Areas (&lt; 65% Accuracy)</span>
                </div>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-rose-200 text-rose-900">
                  Needs Revision
                </span>
              </div>
              
              <p className="text-xs text-slate-700 leading-relaxed">
                Chapters where errors concentrated across your mock attempts and practice sets:
              </p>

              <div className="space-y-2 pt-1">
                {weakTopics.length > 0 ? (
                  weakTopics.map((top) => (
                    <div key={top.topic_name} className="p-3 bg-white rounded-xl border border-rose-200 flex items-center justify-between text-xs shadow-2xs">
                      <div>
                        <span className="font-bold text-slate-900 block">{top.topic_name}</span>
                        <span className="text-[10px] text-slate-500">{top.subject_name}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[11px]">
                          {top.incorrect_count} Errors ({top.accuracy}%)
                        </span>
                        <Link
                          href={top.topic_id ? `/pyqs/practice?topic=${top.topic_id}&mode=adaptive` : '/pyqs/practice?mode=adaptive'}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-[10px] transition-colors"
                        >
                          Drill →
                        </Link>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 bg-white rounded-xl border border-dashed border-rose-200 text-xs text-slate-600 flex items-center space-x-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>No critical weak topics identified yet. Start practicing to detect areas for improvement.</span>
                  </div>
                )}
              </div>
            </div>

            <Link
              href={weakTopics.length > 0 && weakTopics[0].topic_id ? `/pyqs/practice?topic=${weakTopics[0].topic_id}&mode=adaptive` : '/pyqs/practice?mode=adaptive'}
              className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs text-center flex items-center justify-center space-x-2 shadow-md shadow-rose-600/20 hover:shadow-rose-600/30 transition-all"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>Practice Weak Area Drills</span>
            </Link>
          </div>

          {/* Card 2: Strong Topics */}
          <div className="p-6 sm:p-7 rounded-3xl bg-emerald-50/60 border border-emerald-200 space-y-5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-emerald-950 font-black text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Strong Topics (&gt;= 75% Accuracy)</span>
                </div>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900">
                  High Mastery
                </span>
              </div>
              
              <p className="text-xs text-slate-700 leading-relaxed">
                Chapters where your accuracy and speed consistently exceed target cutoffs:
              </p>

              <div className="space-y-2 pt-1">
                {strongTopics.length > 0 ? (
                  strongTopics.map((top) => (
                    <div key={top.topic_name} className="p-3 bg-white rounded-xl border border-emerald-200 flex items-center justify-between text-xs shadow-2xs">
                      <div>
                        <span className="font-bold text-slate-900 block">{top.topic_name}</span>
                        <span className="text-[10px] text-slate-500">{top.subject_name}</span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[11px]">
                        {top.accuracy}% Accuracy
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="p-4 bg-white rounded-xl border border-dashed border-emerald-200 text-xs text-slate-500 flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Complete more mock drills to calculate and display your top strengths.</span>
                  </div>
                )}
              </div>
            </div>

            <Link
              href="/mock-tests"
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs text-center flex items-center justify-center space-x-2 shadow-md shadow-emerald-600/20 hover:shadow-emerald-600/30 transition-all"
            >
              <Award className="w-4 h-4" />
              <span>Test Knowledge in Full Mocks</span>
            </Link>
          </div>

        </div>

        {/* 6. "MY MISTAKES" & BOOKMARKS REVIEW SECTION */}
        <div id="vault" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-5 scroll-mt-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-bold text-slate-900">My Mistakes & Revision Vault</h3>
                {revisionStats && revisionStats.dueTodayCount > 0 && (
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                    🔴 {revisionStats.dueTodayCount} Due Today
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">Review questions you got wrong and revisit step-by-step solutions</p>
            </div>

            <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                onClick={() => setActiveReviewTab('mistakes')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeReviewTab === 'mistakes' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                My Mistakes ({incorrectAnswers.length})
              </button>
              <button
                onClick={() => setActiveReviewTab('bookmarks')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeReviewTab === 'bookmarks' ? 'bg-white text-purple-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Saved Bookmarks ({bookmarks.length})
              </button>
            </div>
          </div>

          {/* Mistakes List */}
          {activeReviewTab === 'mistakes' && (
            <div className="space-y-3">
              {incorrectAnswers.length > 0 ? (
                incorrectAnswers.map((ans, idx) => (
                  <div
                    key={ans.id || idx}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-all space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-600 bg-slate-200/80 px-2 py-0.5 rounded text-[10px]">
                        {ans.question?.subject?.name || 'General Studies'}
                      </span>
                      <div className="flex items-center space-x-2">
                        <span className="text-rose-600 font-bold">Your Ans: Option {ans.selected_option || 'None'}</span>
                        <span className="text-slate-300">|</span>
                        <span className="text-emerald-700 font-bold">Correct: Option {ans.question?.correct_option}</span>
                      </div>
                    </div>

                    <div className="font-bold text-slate-900 line-clamp-2">
                      <MathRenderer text={ans.question?.question_text || 'Question Statement'} />
                    </div>

                    <div className="pt-1 flex items-center justify-between text-[11px] gap-2">
                      <span className="text-slate-500 line-clamp-1 max-w-lg">
                        <strong>Solution:</strong> {ans.question?.explanation || 'See full formula breakdown.'}
                      </span>
                      <div className="flex items-center space-x-2 shrink-0">
                        <Link
                          href="/revision"
                          className="font-bold text-indigo-600 hover:underline"
                        >
                          Revise in Center →
                        </Link>
                        <span className="text-slate-300">|</span>
                        <Link
                          href={`/pyqs/practice?qid=${ans.question?.id}`}
                          className="font-bold text-brand-600 hover:underline"
                        >
                          Re-attempt Drill →
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 bg-slate-50 rounded-2xl text-xs text-slate-400 space-y-1 border border-dashed border-slate-200">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                  <p className="font-bold text-slate-700">Zero incorrect answers in your history!</p>
                  <p>Keep taking mocks and drills to track mistake revision items here.</p>
                </div>
              )}
            </div>
          )}

          {/* Bookmarks List */}
          {activeReviewTab === 'bookmarks' && (
            <div className="space-y-3">
              {bookmarks.length > 0 ? (
                bookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1">
                      <span className="font-bold text-purple-700 uppercase text-[10px]">
                        {bm.content_type || 'Question'}
                      </span>
                      <h4 className="font-bold text-slate-900 line-clamp-1">
                        {bm.metadata?.title || bm.metadata?.question_text || 'Saved revision item'}
                      </h4>
                    </div>
                    <Link
                      href="/bookmarks"
                      className="px-3.5 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs shrink-0"
                    >
                      Open
                    </Link>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 bg-slate-50 rounded-2xl text-xs text-slate-400 space-y-1 border border-dashed border-slate-200">
                  <Bookmark className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="font-bold text-slate-700">No bookmarked questions saved yet.</p>
                  <p>Click the bookmark icon during test attempts or PYQ practice to save questions here.</p>
                </div>
              )}
            </div>
          )}

        </div>

        {/* 7. RECENT MOCK TEST SUBMISSIONS TABLE */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">Recent Test Submissions</h3>
              <p className="text-xs text-slate-500">Full scorecards and percentile analytics</p>
            </div>
            <Link href="/mock-tests" className="text-xs font-bold text-brand-600 hover:underline">
              Browse All Tests →
            </Link>
          </div>

          {completedAttempts.length > 0 ? (
            <div className="overflow-x-auto border border-slate-100 rounded-2xl">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Test Title</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Score</th>
                    <th className="py-3 px-3">Accuracy</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {completedAttempts.map((att) => (
                    <tr key={`${att.session_type}-${att.id}`} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                          <span>{att.display_title}</span>
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                              att.session_type === 'practice_set'
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : 'bg-brand-50 text-brand-700 border border-brand-200'
                            }`}
                          >
                            {att.session_type === 'practice_set' ? 'Practice Set' : 'Mock Test'}
                          </span>
                        </div>
                        {att.display_exam && (
                          <div className="text-[11px] text-slate-400 font-medium">{att.display_exam}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-slate-400 text-xs">{formatDate(att.display_date)}</td>
                      <td className="py-3.5 px-3 font-black text-slate-900">
                        {Number(att.score || 0).toFixed(att.score % 1 === 0 ? 0 : 1)} Marks
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-xs ${
                          Number(att.accuracy) >= 75 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {Math.round(Number(att.accuracy || 0))}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={att.result_href}
                          className="inline-flex items-center space-x-1 text-xs font-bold text-brand-600 hover:text-brand-800"
                        >
                          <span>{att.action_label}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-10 bg-slate-50 rounded-2xl space-y-3 border border-dashed border-slate-200">
              <Clock className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No test attempts logged yet.</p>
              <Link
                href="/mock-tests"
                className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs transition-all shadow-sm"
              >
                Start First Mock Test
              </Link>
            </div>
          )}
        </div>
        </>)}
      </main>

    </div>
  );
}
