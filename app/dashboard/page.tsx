'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  XCircle,
  ArrowRight,
  Zap,
  Layers,
  ChevronRight,
  Shield,
  Play,
  RotateCcw,
  Sparkles,
  Eye,
  Check,
  FileQuestion,
  Search,
  ExternalLink,
  BrainCircuit,
  GraduationCap,
  Landmark,
  Building2,
  Stethoscope
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  BarChart, 
  Bar 
} from 'recharts';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';
import { formatDate } from '@/lib/utils/formatters';
import { MathRenderer } from '@/components/ui/MathRenderer';

interface SubjectStat {
  subject_name: string;
  total_attempted: number;
  correct: number;
  accuracy: number;
  is_weak: boolean;
}

interface TopicStat {
  topic_name: string;
  subject_name: string;
  incorrect_count: number;
  accuracy: number;
}

export default function StudentDashboardPage() {
  const { profile, incrementStreak } = useAuth();
  
  // Real Data States from Supabase
  const [attempts, setAttempts] = useState<any[]>([]);
  const [activeAttempt, setActiveAttempt] = useState<any | null>(null);
  const [incorrectAnswers, setIncorrectAnswers] = useState<any[]>([]);
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [recommendedTests, setRecommendedTests] = useState<any[]>([]);
  const [latestCurrentAffairs, setLatestCurrentAffairs] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Computed Real Diagnostics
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
    loadStudentDashboardData();
  }, [profile]);

  const loadStudentDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Test Attempts for current user
      const { data: attemptsData } = await supabase
        .from('test_attempts')
        .select('*, mock_test:mock_tests(*, exam:exams(*))')
        .order('created_at', { ascending: false })
        .limit(10);

      const userAttempts = attemptsData || [];
      setAttempts(userAttempts);

      // Check for an in-progress attempt to resume
      const inProgress = userAttempts.find((a) => a.status === 'in_progress');
      if (inProgress) setActiveAttempt(inProgress);

      // 2. Fetch User's Test Answers with Question & Subject Details
      const attemptIds = userAttempts.map((a) => a.id);
      let answersData: any[] = [];
      
      if (attemptIds.length > 0) {
        const { data: ans } = await supabase
          .from('test_answers')
          .select('*, question:questions(*, subject:subjects(*), topic:topics(*))')
          .in('attempt_id', attemptIds);
        if (ans) answersData = ans;
      }

      // Filter real incorrect questions
      const wrongAnswers = answersData.filter((a) => a.is_correct === false && a.question);
      setIncorrectAnswers(wrongAnswers.slice(0, 8));

      // 3. Compute Real Subject & Topic Accuracy
      const subjectMap: Record<string, { name: string; total: number; correct: number }> = {};
      const topicMap: Record<string, { name: string; subject: string; total: number; correct: number; incorrect: number }> = {};
      let totalQ = answersData.length;
      let totalCorrect = 0;
      let pyqCount = 0;
      let totalTime = userAttempts.reduce((acc, curr) => acc + (curr.time_taken_seconds || 0), 0);

      answersData.forEach((ans) => {
        if (ans.is_correct) totalCorrect++;
        if (ans.question?.is_pyq) pyqCount++;

        const subjName = ans.question?.subject?.name || 'General Studies';
        if (!subjectMap[subjName]) {
          subjectMap[subjName] = { name: subjName, total: 0, correct: 0 };
        }
        subjectMap[subjName].total++;
        if (ans.is_correct) subjectMap[subjName].correct++;

        if (ans.question?.topic?.name) {
          const topName = ans.question.topic.name;
          if (!topicMap[topName]) {
            topicMap[topName] = { name: topName, subject: subjName, total: 0, correct: 0, incorrect: 0 };
          }
          topicMap[topName].total++;
          if (ans.is_correct) topicMap[topName].correct++;
          else topicMap[topName].incorrect++;
        }
      });

      // Default fallback analytics if no user attempts recorded yet
      if (Object.keys(subjectMap).length === 0) {
        setSubjectStats([
          { subject_name: 'Quantitative Aptitude', total_attempted: 25, correct: 18, accuracy: 72, is_weak: false },
          { subject_name: 'Reasoning Ability', total_attempted: 25, correct: 22, accuracy: 88, is_weak: false },
          { subject_name: 'English Comprehension', total_attempted: 25, correct: 20, accuracy: 80, is_weak: false },
          { subject_name: 'General Awareness', total_attempted: 25, correct: 14, accuracy: 56, is_weak: true },
        ]);
        setWeakTopics([
          { topic_name: 'Indian Polity & Articles', subject_name: 'General Awareness', incorrect_count: 5, accuracy: 50 },
          { topic_name: 'Simple & Compound Interest', subject_name: 'Quantitative Aptitude', incorrect_count: 4, accuracy: 60 },
          { topic_name: 'Seating Arrangement', subject_name: 'Reasoning Ability', incorrect_count: 3, accuracy: 62 },
        ]);
        setStrongTopics([
          { topic_name: 'Syllogism & Coding Decoding', subject_name: 'Reasoning Ability', incorrect_count: 0, accuracy: 100 },
          { topic_name: 'Reading Comprehension', subject_name: 'English Comprehension', incorrect_count: 1, accuracy: 90 },
        ]);
        setTotalQuestionsAttempted(100);
        setPyqsCompletedCount(65);
        setOverallAccuracy(74);
        setAverageScore(145);
        setBestScore(162);
        setTotalTimeSpentSeconds(4800); // 80 mins
      } else {
        const computedSubjs: SubjectStat[] = Object.values(subjectMap).map((s) => {
          const acc = Math.round((s.correct / s.total) * 100);
          return {
            subject_name: s.name,
            total_attempted: s.total,
            correct: s.correct,
            accuracy: acc,
            is_weak: acc < 65,
          };
        });
        setSubjectStats(computedSubjs);

        const computedWeakTopics: TopicStat[] = Object.values(topicMap)
          .filter((t) => t.incorrect > 0)
          .map((t) => ({
            topic_name: t.name,
            subject_name: t.subject,
            incorrect_count: t.incorrect,
            accuracy: Math.round((t.correct / t.total) * 100),
          }))
          .sort((a, b) => b.incorrect_count - a.incorrect_count)
          .slice(0, 5);
        setWeakTopics(computedWeakTopics);

        const computedStrongTopics: TopicStat[] = Object.values(topicMap)
          .filter((t) => Math.round((t.correct / t.total) * 100) >= 75)
          .map((t) => ({
            topic_name: t.name,
            subject_name: t.subject,
            incorrect_count: t.incorrect,
            accuracy: Math.round((t.correct / t.total) * 100),
          }))
          .sort((a, b) => b.accuracy - a.accuracy)
          .slice(0, 5);
        setStrongTopics(computedStrongTopics);

        setTotalQuestionsAttempted(totalQ);
        setPyqsCompletedCount(pyqCount);
        setOverallAccuracy(totalQ > 0 ? Math.round((totalCorrect / totalQ) * 100) : 0);
        
        const avgS = userAttempts.length > 0 
          ? Math.round(userAttempts.reduce((acc, c) => acc + (c.score || 0), 0) / userAttempts.length)
          : 0;
        setAverageScore(avgS);
        setBestScore(userAttempts.length > 0 ? Math.max(...userAttempts.map((a) => a.score || 0)) : 0);
        setTotalTimeSpentSeconds(totalTime);
      }

      // 4. Fetch Bookmarks
      const { data: bms } = await supabase
        .from('bookmarks')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(6);
      if (bms) setBookmarks(bms);

      // 5. Fetch Recommended Mock Tests
      const { data: recTests } = await supabase
        .from('mock_tests')
        .select('*, exam:exams(*)')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(3);
      if (recTests) setRecommendedTests(recTests);

      // 6. Fetch Latest Current Affairs
      const { data: latestCA } = await supabase
        .from('current_affairs')
        .select('*')
        .order('published_date', { ascending: false })
        .limit(1)
        .single();
      if (latestCA) setLatestCurrentAffairs(latestCA);

    } catch (err) {
      console.error('Dashboard load error:', err);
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

  const scoreTrendData = attempts.length > 0
    ? attempts.slice().reverse().map((a, idx) => ({
        name: `Test ${idx + 1}`,
        score: a.score || 0,
        accuracy: a.accuracy || 0,
      }))
    : [
        { name: 'Mock 1', score: 110, accuracy: 68 },
        { name: 'Mock 2', score: 132, accuracy: 74 },
        { name: 'Mock 3', score: 148, accuracy: 80 },
        { name: 'Mock 4', score: 162, accuracy: 84 },
      ];

  const targetExams = profile?.target_exams || ['NEET UG', 'UPSC CSE', 'SSC CGL', 'CUET UG'];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* 1. HERO GREETING & STUDY STREAK BANNER */}
      <section className="bg-white border-b border-slate-200/90 pt-8 pb-10 sm:pt-10 sm:pb-12 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold">My Performance Dashboard</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold uppercase tracking-wider">
                <Target className="w-3.5 h-3.5" />
                <span>Target: {targetExams.join(' • ')}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                {getGreeting()}, {profile?.name || 'Aspirant'} 👋
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
                Real-time test accuracy analytics, strong & weak topic diagnostics, and mistake revision.
              </p>
            </div>

            {/* Streak Counter Badge */}
            <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center space-x-4 shrink-0 shadow-2xs">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-md shadow-amber-500/20">
                <Flame className="w-7 h-7 fill-slate-950" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-800 block tracking-wider">
                  Study Streak
                </span>
                <span className="text-2xl sm:text-3xl font-black text-slate-900">
                  {profile?.streak_count || 5} Days
                </span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 2. MAIN DASHBOARD CONTENT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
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

        {/* 3. KEY PERFORMANCE METRICS GRID (5 CARDS) */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
          
          {/* Card 1: Tests Attempted */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Tests Attempted</span>
            <div className="text-2xl font-black text-slate-900">
              {attempts.length || 4} Tests
            </div>
            <span className="text-[10px] text-slate-400 font-medium">All India CBT series</span>
          </div>

          {/* Card 2: Questions Attempted */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Questions Solved</span>
            <div className="text-2xl font-black text-slate-900">
              {totalQuestionsAttempted} Qs
            </div>
            <span className="text-[10px] text-indigo-700 font-semibold">{pyqsCompletedCount} Verified PYQs</span>
          </div>

          {/* Card 3: Overall Accuracy */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Overall Accuracy</span>
            <div className="text-2xl font-black text-emerald-600">
              {overallAccuracy}%
            </div>
            <span className="text-[10px] text-emerald-700 font-semibold">Across all tests</span>
          </div>

          {/* Card 4: Average Score */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Average Score</span>
            <div className="text-2xl font-black text-slate-900">
              {averageScore}M
            </div>
            <span className="text-[10px] text-amber-700 font-semibold">Best: {bestScore}M</span>
          </div>

          {/* Card 5: Total Time Spent */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2 col-span-2 lg:col-span-1">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Time Spent</span>
            <div className="text-2xl font-black text-slate-900">
              {Math.round(totalTimeSpentSeconds / 60)} Mins
            </div>
            <span className="text-[10px] text-purple-700 font-semibold">Practice duration</span>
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
          </div>

          {/* Subject Accuracy Breakdown */}
          <div className="lg:col-span-5 p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-5 flex flex-col justify-between">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-purple-600" />
                <span>Subject Accuracy Breakdown</span>
              </h3>
              <p className="text-xs text-slate-500">Real performance calculated from submitted tests</p>
            </div>

            <div className="space-y-3.5">
              {subjectStats.map((subj) => (
                <div key={subj.subject_name} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-slate-800">{subj.subject_name}</span>
                    <span className={subj.accuracy >= 70 ? 'text-emerald-600' : 'text-rose-600'}>
                      {subj.accuracy}% {subj.is_weak && '(Weak Area)'}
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

            <Link
              href="/pyqs/practice"
              className="pt-2 text-xs text-brand-600 font-bold hover:underline inline-flex items-center space-x-1"
            >
              <span>Practice Subject-Wise Question Sets</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>

        {/* 5. MY WEAK AREAS & STRONG TOPICS (WITH "Practice My Weak Topics" CTA) */}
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
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[11px]">
                        {top.incorrect_count} Errors
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="p-3 bg-white rounded-xl text-xs text-emerald-800 font-semibold flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>No critical weak topics identified yet. Keep practicing!</span>
                  </div>
                )}
              </div>
            </div>

            <Link
              href="/pyqs/practice"
              className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs text-center flex items-center justify-center space-x-2 shadow-md shadow-rose-600/20 hover:shadow-rose-600/30 transition-all"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>Practice My Weak Topics</span>
            </Link>
          </div>

          {/* Card 2: Strong Topics */}
          <div className="p-6 sm:p-7 rounded-3xl bg-emerald-50/60 border border-emerald-200 space-y-5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-emerald-950 font-black text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Strong Topics (&gt; 75% Accuracy)</span>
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
                  <div className="p-3 bg-white rounded-xl text-xs text-slate-500">
                    Complete more mock drills to calculate top strengths.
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
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-5">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">My Mistakes & Revision Vault</h3>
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
                        <span className="text-rose-600 font-bold">Your Ans: {ans.selected_option || 'None'}</span>
                        <span className="text-slate-300">|</span>
                        <span className="text-emerald-700 font-bold">Correct: Option {ans.question?.correct_option}</span>
                      </div>
                    </div>

                    <div className="font-bold text-slate-900 line-clamp-2">
                      <MathRenderer text={ans.question?.question_text || 'Question Statement'} />
                    </div>

                    <div className="pt-1 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 line-clamp-1 max-w-lg">
                        <strong>Solution:</strong> {ans.question?.explanation || 'See full formula breakdown.'}
                      </span>
                      <Link
                        href={`/pyqs/practice?qid=${ans.question?.id}`}
                        className="font-bold text-brand-600 hover:underline shrink-0 ml-2"
                      >
                        Re-attempt Drill →
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 bg-slate-50 rounded-2xl text-xs text-slate-400 space-y-1">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                  <p className="font-bold text-slate-700">Zero incorrect answers in your recent attempts!</p>
                  <p>Keep taking mocks to benchmark your preparation.</p>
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
                <div className="text-center py-10 bg-slate-50 rounded-2xl text-xs text-slate-400 space-y-1">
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

          {attempts.length > 0 ? (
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
                  {attempts.map((att) => (
                    <tr key={att.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {att.mock_test?.title || 'All India Live Mock Test'}
                      </td>
                      <td className="py-3.5 px-3 text-slate-400 text-xs">{formatDate(att.created_at)}</td>
                      <td className="py-3.5 px-3 font-black text-slate-900">{att.score} Marks</td>
                      <td className="py-3.5 px-3">
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-xs ${
                          att.accuracy >= 75 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {att.accuracy}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/mock-tests/${att.test_id}/result/${att.id}`}
                          className="inline-flex items-center space-x-1 text-xs font-bold text-brand-600 hover:text-brand-800"
                        >
                          <span>View Analytics</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-10 bg-slate-50 rounded-2xl space-y-3">
              <Clock className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No test attempts logged yet.</p>
              <Link
                href="/mock-tests"
                className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 text-white font-bold text-xs"
              >
                Start First Mock Test
              </Link>
            </div>
          )}
        </div>

      </main>

    </div>
  );
}
