'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import { 
  Award, 
  Target, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Sparkles, 
  RotateCcw, 
  Bookmark, 
  Flag, 
  ArrowRight,
  TrendingUp,
  BarChart2,
  HelpCircle,
  Zap,
  Layers,
  ChevronDown,
  Timer,
  AlertCircle,
  BookOpen
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { MockTest, Question, QuestionOption, UserTestAnswer } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { formatTimeFriendly } from '@/lib/utils/formatters';
import { useAuth } from '@/lib/context/AuthContext';
import { randomizeQuestionsOptions } from '@/lib/utils/randomizeOptions';

export default function MockTestResultPage() {
  const params = useParams();
  const router = useRouter();
  const testId = params?.testId as string;
  const attemptId = params?.attemptId as string;
  const { profile } = useAuth();

  const [test, setTest] = useState<MockTest | null>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, UserTestAnswer>>({});
  const [evaluation, setEvaluation] = useState<any>(null);
  
  // Review filter
  const [reviewFilter, setReviewFilter] = useState<'all' | 'incorrect' | 'correct' | 'unattempted'>('incorrect');
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  
  // Retry Incorrect Questions Mini-Drill State
  const [retryMiniMode, setRetryMiniMode] = useState(false);
  const [retryIndex, setRetryIndex] = useState(0);
  const [retrySelection, setRetrySelection] = useState<string | null>(null);
  const [retrySubmitted, setRetrySubmitted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadResult = async () => {
      // 1. Try local cache first for instantaneous high-fidelity loading
      const localResult = localStorage.getItem(`taiyari_last_result_${attemptId}`);
      if (localResult) {
        try {
          const parsed = JSON.parse(localResult);
          setTest(parsed.test);
          setQuestions(parsed.questions);
          setAnswers(parsed.answers);
          setEvaluation(parsed.evaluation);

          if (parsed.evaluation?.accuracy >= 75) {
            confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
          }
          setLoading(false);
          return;
        } catch (e) {
          console.error(e);
        }
      }

      // 2. Fetch from Supabase
      try {
        const [attemptRes, testRes] = await Promise.all([
          supabase.from('test_attempts').select('*').eq('id', attemptId).single(),
          supabase.from('mock_tests').select('*, exam:exams(*)').eq('id', testId).single(),
        ]);

        if (testRes.data) setTest(testRes.data);

        if (attemptRes.data) {
          setEvaluation({
            score: attemptRes.data.score,
            accuracy: attemptRes.data.accuracy,
            timeTakenSeconds: attemptRes.data.time_taken_seconds,
            sectionScores: attemptRes.data.section_scores || {},
            ...attemptRes.data.summary,
          });

          // Fetch answers
          const { data: ansData } = await supabase
            .from('test_answers')
            .select(`
              id,
              attempt_id,
              question_id,
              selected_option,
              is_correct,
              time_spent_seconds,
              marked_for_review,
              created_at,
              question:questions(
                id,
                question_number,
                question_text,
                question_text_hi,
                question_image,
                explanation,
                explanation_hi,
                explanation_image_path,
                correct_option,
                difficulty,
                marks,
                negative_marks,
                language,
                options:question_options(id, option_key, option_text, option_text_hi, option_image),
                subject:subjects(id, name, slug)
              )
            `)
            .eq('attempt_id', attemptId);

          if (ansData) {
            const mappedQ: any[] = [];
            const mappedAns: Record<string, UserTestAnswer> = {};

            ansData.forEach((a: any) => {
              if (a.question) {
                mappedQ.push(a.question);
                mappedAns[a.question_id] = {
                  questionId: a.question_id,
                  selectedOption: a.selected_option,
                  markedForReview: a.marked_for_review,
                  timeSpentSeconds: a.time_spent_seconds || 0,
                  status: a.selected_option ? 'answered' : 'not_answered',
                };
              }
            });

            const randomizedQ = randomizeQuestionsOptions(mappedQ, attemptId);
            setQuestions(randomizedQ);
            setAnswers(mappedAns);
          }
        }
      } finally {
        setLoading(false);
      }
    };

    loadResult();
  }, [attemptId, testId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-semibold text-slate-500">Calculating your performance analytics...</p>
      </div>
    );
  }

  if (!test || !evaluation) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-slate-900">Scorecard Not Found</h2>
        <p className="text-xs text-slate-500">The attempt records could not be loaded.</p>
        <Link href="/mock-tests" className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold">
          Explore Tests
        </Link>
      </div>
    );
  }

  // Filter questions according to user selection
  const incorrectQuestions = questions.filter((q) => {
    const ans = answers[q.id];
    return ans?.selectedOption && ans.selectedOption !== q.correct_option;
  });

  const correctQuestions = questions.filter((q) => {
    const ans = answers[q.id];
    return ans?.selectedOption && ans.selectedOption === q.correct_option;
  });

  const unattemptedQuestions = questions.filter((q) => {
    const ans = answers[q.id];
    return !ans || !ans.selectedOption;
  });

  const filteredQuestions = 
    reviewFilter === 'incorrect' ? incorrectQuestions :
    reviewFilter === 'correct' ? correctQuestions :
    reviewFilter === 'unattempted' ? unattemptedQuestions : questions;

  const retryCurrentQ = incorrectQuestions[retryIndex];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      
      {/* 1. HERO SCORECARD BANNER */}
      <div className="bg-gradient-to-br from-brand-950 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-10 shadow-xl space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-1.5 px-3 py-0.5 rounded-full bg-brand-500/20 border border-brand-400/30 text-brand-300 text-xs font-bold uppercase">
              <Award className="w-3.5 h-3.5" />
              <span>Official CBT Examination Scorecard</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black">{test.title}</h1>
          </div>

          <div className="flex items-center space-x-2">
            <Link
              href={`/mock-tests/${test.id}`}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors flex items-center space-x-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Re-Take Full Mock</span>
            </Link>
            <Link
              href="/dashboard"
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-md transition-colors"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>

        {/* 4 Score Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-center">
          
          <div className="space-y-1 p-4 rounded-2xl bg-white/5 border border-white/10">
            <span className="text-[11px] uppercase font-bold text-slate-400 block">Total Score</span>
            <div className="text-3xl sm:text-4xl font-black text-amber-400">
              {evaluation.score} <span className="text-sm font-normal text-slate-400">/ {test.total_marks}</span>
            </div>
            <span className="text-[10px] text-slate-300">Passing Cutoff: ~65%</span>
          </div>

          <div className="space-y-1 p-4 rounded-2xl bg-white/5 border border-white/10">
            <span className="text-[11px] uppercase font-bold text-slate-400 block">Overall Accuracy</span>
            <div className={`text-3xl sm:text-4xl font-black ${
              evaluation.accuracy >= 75 ? 'text-emerald-400' : 'text-amber-400'
            }`}>
              {evaluation.accuracy}%
            </div>
            <span className="text-[10px] text-slate-300">Precision Target: 80%+</span>
          </div>

          <div className="space-y-1 p-4 rounded-2xl bg-white/5 border border-white/10">
            <span className="text-[11px] uppercase font-bold text-slate-400 block">Estimated Percentile</span>
            <div className="text-3xl sm:text-4xl font-black text-brand-400">
              {evaluation.percentile || 84.5}%
            </div>
            <span className="text-[10px] text-slate-300">Rank Approx: #{evaluation.rankEstimate || 24}</span>
          </div>

          <div className="space-y-1 p-4 rounded-2xl bg-white/5 border border-white/10">
            <span className="text-[11px] uppercase font-bold text-slate-400 block">Time Taken</span>
            <div className="text-3xl sm:text-4xl font-black text-slate-200">
              {formatTimeFriendly(evaluation.timeTakenSeconds || 1800)}
            </div>
            <span className="text-[10px] text-slate-300">Allocated: {test.duration_minutes} Mins</span>
          </div>

        </div>

        {/* Question Attempt Status Summary Bar */}
        <div className="pt-4 border-t border-white/10 grid grid-cols-4 gap-3 text-center text-xs">
          <div className="flex flex-col items-center">
            <span className="font-extrabold text-emerald-400 text-lg">{evaluation.correct || 0}</span>
            <span className="text-slate-400 text-[11px]">Correct (+{test.default_positive_marks})</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="font-extrabold text-rose-400 text-lg">{evaluation.incorrect || 0}</span>
            <span className="text-slate-400 text-[11px]">Incorrect (-{test.default_negative_marks})</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="font-extrabold text-slate-300 text-lg">{evaluation.unattempted || 0}</span>
            <span className="text-slate-400 text-[11px]">Unattempted</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="font-extrabold text-purple-400 text-lg">{evaluation.markedForReview || 0}</span>
            <span className="text-slate-400 text-[11px]">Marked Review</span>
          </div>
        </div>

      </div>

      {/* 2. TIME MANAGEMENT & TOPIC WEAKNESS DIAGNOSTICS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Time Management Card */}
        <div className="lg:col-span-6 p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Timer className="w-5 h-5 text-brand-600" />
            <span>Time Management & Efficiency</span>
          </h3>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-slate-400 font-bold uppercase text-[10px]">Avg Time / Question</span>
              <p className="text-xl font-black text-slate-900">
                {evaluation.averageTimePerQuestion || 42}s
              </p>
              <span className="text-[11px] text-slate-500">Benchmark: &lt; 55s</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-slate-400 font-bold uppercase text-[10px]">Time Traps (&gt; 2 mins)</span>
              <p className="text-xl font-black text-amber-600">
                {evaluation.unusuallyLongQuestionIds?.length || 0} Questions
              </p>
              <span className="text-[11px] text-slate-500">Requires faster elimination</span>
            </div>
          </div>
        </div>

        {/* Topic-Wise Weak Areas Card */}
        <div className="lg:col-span-6 p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-600" />
            <span>Topic-Wise Weak Areas to Revise</span>
          </h3>

          <div className="space-y-2">
            {evaluation.topicWeaknesses && evaluation.topicWeaknesses.length > 0 ? (
              evaluation.topicWeaknesses.slice(0, 3).map((w: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50/70 border border-rose-100 text-xs">
                  <div className="font-semibold text-rose-950">
                    <span className="font-bold text-rose-700 mr-1">[{w.subjectName}]</span>
                    {w.topicName}
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 font-bold text-[11px]">
                    {w.incorrectCount} Mistakes
                  </span>
                </div>
              ))
            ) : (
              <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold text-center">
                Great job! No clustered weak topic patterns detected.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* 3. RULE-BASED PERFORMANCE INSIGHTS */}
      {evaluation.insights && evaluation.insights.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <span>Diagnostic Performance Insights</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {evaluation.insights.map((insight: any, idx: number) => {
              const isWarn = insight.type === 'warning';
              return (
                <div
                  key={idx}
                  className={`p-4 sm:p-5 rounded-2xl border flex items-start space-x-3.5 ${
                    isWarn
                      ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                      : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                  }`}
                >
                  {isWarn ? (
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1 text-xs sm:text-sm">
                    <h4 className="font-bold">{insight.title}</h4>
                    <p className="leading-relaxed text-slate-700">{insight.message}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. SECTIONAL PERFORMANCE BREAKDOWN TABLE */}
      {evaluation.sectionScores && Object.keys(evaluation.sectionScores).length > 0 && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-brand-600" />
            <span>Section-Wise Performance Breakdown</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Section Name</th>
                  <th className="py-3 px-3">Attempted</th>
                  <th className="py-3 px-3">Correct</th>
                  <th className="py-3 px-3">Incorrect</th>
                  <th className="py-3 px-3">Accuracy</th>
                  <th className="py-3 px-4">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {Object.entries(evaluation.sectionScores).map(([secName, sec]: any) => (
                  <tr key={secName} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-bold text-slate-900">{secName}</td>
                    <td className="py-3 px-3">{sec.attempted} / {sec.totalQuestions}</td>
                    <td className="py-3 px-3 text-emerald-600 font-bold">{sec.correct}</td>
                    <td className="py-3 px-3 text-rose-600 font-bold">{sec.incorrect}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded font-bold text-xs ${
                        sec.accuracy >= 75 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {sec.accuracy}%
                      </span>
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900">{sec.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. RETRY MISTAKES CALLOUT BANNER */}
      {incorrectQuestions.length > 0 && !retryMiniMode && (
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg shadow-amber-500/20">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-xl font-black">Turn Mistakes into Strengths!</h3>
            <p className="text-xs sm:text-sm font-semibold opacity-90">
              You have {incorrectQuestions.length} incorrect questions. Re-attempt them in a focused mini-drill now.
            </p>
          </div>
          <button
            onClick={() => {
              setRetryIndex(0);
              setRetrySelection(null);
              setRetrySubmitted(false);
              setRetryMiniMode(true);
            }}
            className="px-6 py-3 rounded-2xl bg-slate-950 hover:bg-slate-900 text-white font-black text-xs sm:text-sm shadow-md transition-all shrink-0 flex items-center space-x-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Launch Retry Drill ({incorrectQuestions.length} Questions)</span>
          </button>
        </div>
      )}

      {/* 6. RETRY INCORRECT QUESTIONS MINI-DRILL ENGINE */}
      {retryMiniMode && retryCurrentQ && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white border-2 border-amber-400 shadow-xl space-y-6 animate-in fade-in zoom-in-95 duration-150">
          
          <div className="flex items-center justify-between border-b pb-4">
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 rounded-xl bg-amber-500 text-slate-950 font-black text-xs">
                Retry Drill: #{retryIndex + 1} of {incorrectQuestions.length}
              </span>
              <span className="text-xs text-slate-500 font-semibold">{retryCurrentQ.subject?.name}</span>
            </div>
            <button
              onClick={() => setRetryMiniMode(false)}
              className="text-xs text-slate-400 hover:text-slate-700 font-bold"
            >
              Exit Retry Mode
            </button>
          </div>

          <div className="text-base font-semibold text-slate-900">
            <MathRenderer content={retryCurrentQ.question_text} />
          </div>

          <div className="space-y-2.5">
            {retryCurrentQ.options?.map((opt: any) => {
              const canonicalKey = opt.canonical_key || opt.option_key;
              const displayLabel = opt.display_label || opt.option_key;
              const isSelected = retrySelection === canonicalKey;
              const isCorrectKey = canonicalKey === retryCurrentQ.correct_option;

              let style = 'border-slate-200 bg-white hover:border-amber-400 text-slate-800';
              if (retrySubmitted) {
                if (isCorrectKey) style = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
                else if (isSelected) style = 'border-rose-400 bg-rose-50 text-rose-950 font-bold';
              } else if (isSelected) {
                style = 'border-amber-500 bg-amber-50 text-amber-950 font-bold';
              }

              return (
                <button
                  key={opt.id || canonicalKey}
                  disabled={retrySubmitted}
                  onClick={() => setRetrySelection(canonicalKey)}
                  className={`w-full p-3.5 rounded-2xl border text-left flex items-start space-x-3 text-xs sm:text-sm transition-all ${style}`}
                >
                  <span className="w-6 h-6 rounded-lg bg-slate-100 font-bold flex items-center justify-center shrink-0">
                    {displayLabel}
                  </span>
                  <div className="flex-1 pt-0.5">
                    <MathRenderer content={opt.option_text} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Retry Action Controls */}
          <div className="flex items-center justify-between pt-4 border-t">
            {!retrySubmitted ? (
              <button
                disabled={!retrySelection}
                onClick={() => setRetrySubmitted(true)}
                className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-slate-950 font-bold text-xs"
              >
                Check Answer
              </button>
            ) : (
              <div className="space-y-2 flex-1">
                <div className="p-4 rounded-xl bg-slate-900 text-white text-xs space-y-1">
                  <div className="font-bold text-amber-400">Solution:</div>
                  <MathRenderer content={retryCurrentQ.explanation} />
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => {
                      if (retryIndex < incorrectQuestions.length - 1) {
                        setRetryIndex((p) => p + 1);
                        setRetrySelection(null);
                        setRetrySubmitted(false);
                      } else {
                        setRetryMiniMode(false);
                      }
                    }}
                    className="px-6 py-2 rounded-xl bg-brand-600 text-white font-bold text-xs"
                  >
                    {retryIndex < incorrectQuestions.length - 1 ? 'Next Retry Question →' : 'Finish Retry Drill'}
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* 7. QUESTION-BY-QUESTION IN-DEPTH REVIEW */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
          <div>
            <h3 className="text-xl font-bold text-slate-900">In-Depth Question Review & Solutions</h3>
            <p className="text-xs text-slate-500">Filter by outcome to inspect mistakes, time spent, and derivations.</p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
            {([
              { id: 'all', label: `All (${questions.length})` },
              { id: 'incorrect', label: `Incorrect (${incorrectQuestions.length})` },
              { id: 'correct', label: `Correct (${correctQuestions.length})` },
              { id: 'unattempted', label: `Unattempted (${unattemptedQuestions.length})` },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setReviewFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  reviewFilter === tab.id
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Questions Render List */}
        <div className="space-y-6">
          {filteredQuestions.map((q, idx) => {
            const ans = answers[q.id];
            const isCorrect = ans?.selectedOption === q.correct_option;
            const isAttempted = Boolean(ans?.selectedOption);
            const timeSpent = ans?.timeSpentSeconds || 0;

            return (
              <div
                key={q.id}
                className="p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4 bg-white hover:border-slate-300 transition-all"
              >
                {/* Meta Bar */}
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="font-extrabold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                      Q{idx + 1}. {q.subject?.name || 'General'}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500 font-medium">Time Spent: {timeSpent}s</span>
                    {timeSpent > 120 && (
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold text-[10px]">
                        Time Trap
                      </span>
                    )}
                  </div>

                  <span className={`px-2.5 py-0.5 rounded-full font-bold text-xs flex items-center space-x-1 ${
                    isCorrect ? 'bg-emerald-50 text-emerald-700' :
                    isAttempted ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {isCorrect ? 'Correct (+2.0)' : isAttempted ? 'Incorrect (-0.5)' : 'Unattempted'}
                  </span>
                </div>

                {/* Statement */}
                <div className="text-sm sm:text-base font-semibold text-slate-900">
                  <MathRenderer content={q.question_text} />
                </div>

                {/* Options List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {q.options?.map((opt: any) => {
                    const canonicalKey = opt.canonical_key || opt.option_key;
                    const displayLabel = opt.display_label || opt.option_key;
                    const isCandidateChoice = ans?.selectedOption === canonicalKey;
                    const isCorrectAnswerKey = canonicalKey === q.correct_option;

                    let optBg = 'bg-slate-50 border-slate-200 text-slate-700';
                    if (isCorrectAnswerKey) optBg = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold';
                    else if (isCandidateChoice && !isCorrectAnswerKey) optBg = 'bg-rose-50 border-rose-300 text-rose-950 font-bold';

                    return (
                      <div
                        key={opt.id || canonicalKey}
                        className={`p-3 rounded-xl border flex items-center justify-between text-xs ${optBg}`}
                      >
                        <div className="flex items-center space-x-2">
                          <span className="font-bold">{displayLabel}:</span>
                          <span><MathRenderer content={opt.option_text} /></span>
                        </div>
                        {isCorrectAnswerKey && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                        {isCandidateChoice && !isCorrectAnswerKey && <XCircle className="w-4 h-4 text-rose-600" />}
                      </div>
                    );
                  })}
                </div>

                {/* Verified Explanation Box */}
                <div className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs space-y-1.5">
                  <div className="font-bold text-amber-400 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Detailed Step-by-Step Solution:</span>
                  </div>
                  <div className="text-slate-200 leading-relaxed font-normal">
                    <MathRenderer content={q.explanation} />
                  </div>
                </div>

              </div>
            );
          })}
        </div>

      </div>

    </div>
  );
}
