'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  ArrowLeft, 
  Clock, 
  Sparkles, 
  AlertTriangle, 
  Calendar, 
  Award,
  ChevronRight,
  ShieldCheck,
  Zap,
  Target
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { randomizeQuestionOptions } from '@/lib/utils/randomizeOptions';
import { 
  RevisionStats, 
  RevisionDueItem, 
  fetchRevisionStats, 
  fetchDueRevisionQuestions, 
  submitRevisionAnswer 
} from '@/lib/utils/spacedRevision';

export function RevisionCenterClient() {
  const { profile, loading: authLoading } = useAuth();

  const [stats, setStats] = useState<RevisionStats>({
    dueTodayCount: 0,
    overdueCount: 0,
    upcomingCount: 0,
    repeatedMistakesCount: 0,
    masteredCount: 0,
    totalActiveCount: 0,
    nextDueAt: null,
  });

  const [dueQuestions, setDueQuestions] = useState<RevisionDueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'due' | 'repeated' | 'mastered'>('due');

  // Drill Session State
  const [isDrilling, setIsDrilling] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [evalResult, setEvalResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sessionResults, setSessionResults] = useState<Array<{
    questionId: string;
    isCorrect: boolean;
    level: number;
    mastered: boolean;
  }>>([]);
  const [isSessionComplete, setIsSessionComplete] = useState(false);

  useEffect(() => {
    if (!authLoading && profile?.id) {
      loadData(profile.id);
    } else if (!authLoading && !profile?.id) {
      setLoading(false);
    }
  }, [profile?.id, authLoading]);

  const loadData = async (userId: string) => {
    setLoading(true);
    try {
      const [statsData, dueData] = await Promise.all([
        fetchRevisionStats(userId),
        fetchDueRevisionQuestions(userId, 15),
      ]);
      setStats(statsData);
      setDueQuestions(dueData);
    } catch (err) {
      console.error('Failed to load revision data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartDrill = () => {
    if (dueQuestions.length === 0) return;
    const revisionSeed = `revision_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const randomized = dueQuestions.map((item) => ({
      ...item,
      question: item.question
        ? (randomizeQuestionOptions(item.question as any, revisionSeed) as any)
        : item.question,
    }));
    setDueQuestions(randomized);
    setIsDrilling(true);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsSubmitted(false);
    setEvalResult(null);
    setSessionResults([]);
    setIsSessionComplete(false);
  };

  const handleSubmitCurrent = async () => {
    if (!selectedOption || !currentQuestion || submitting) return;
    setSubmitting(true);

    try {
      const res = await submitRevisionAnswer(
        currentQuestion.id,
        selectedOption,
        15
      );
      setEvalResult(res);
      setIsSubmitted(true);

      setSessionResults((prev) => [
        ...prev,
        {
          questionId: currentQuestion.id,
          isCorrect: res.is_correct,
          level: res.revision_level,
          mastered: res.mastered,
        },
      ]);
    } catch (err) {
      console.error('Error submitting revision answer:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < dueQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsSubmitted(false);
      setEvalResult(null);
    } else {
      setIsSessionComplete(true);
      if (profile?.id) {
        loadData(profile.id);
      }
    }
  };

  const currentItem = dueQuestions[currentIndex];
  const currentQuestion = currentItem?.question;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-3 py-20">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-500">Loading your Spaced Revision queue...</p>
      </div>
    );
  }

  // Active Interactive Drill Session
  if (isDrilling && currentQuestion && !isSessionComplete) {
    const totalQ = dueQuestions.length;
    const progressPct = Math.round(((currentIndex + 1) / totalQ) * 100);

    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 pt-8">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
          
          {/* Header Bar */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setIsDrilling(false)}
              className="inline-flex items-center text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Exit Session
            </button>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-black text-slate-700">
                Question {currentIndex + 1} of {totalQ}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-100 text-brand-700">
                Level {currentItem.revision_level}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-brand-500 to-indigo-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Question Card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            
            {/* Metadata Tags */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-100 text-slate-700 uppercase">
                  {currentQuestion.subject?.name || 'General'}
                </span>
                {currentQuestion.topic?.name && (
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-50 text-slate-500 border border-slate-200">
                    {currentQuestion.topic.name}
                  </span>
                )}
              </div>
              {currentItem.times_failed >= 2 && (
                <span className="inline-flex items-center text-[10px] font-extrabold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Failed {currentItem.times_failed} times
                </span>
              )}
            </div>

            {/* Question Statement */}
            <div className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
              <MathRenderer text={currentQuestion.question_text} />
            </div>

            {/* Options List */}
            <div className="space-y-3 pt-2">
              {(currentQuestion.options || []).map((opt: any) => {
                const canonicalKey = opt.canonical_key || opt.option_key;
                const displayLabel = opt.display_label || opt.option_key;
                const isSelected = selectedOption === canonicalKey;
                const isCorrectOpt = isSubmitted && canonicalKey === evalResult?.correct_option;
                const isWrongSelection = isSubmitted && isSelected && !evalResult?.is_correct;

                return (
                  <button
                    key={opt.id || canonicalKey}
                    type="button"
                    disabled={isSubmitted}
                    onClick={() => setSelectedOption(canonicalKey)}
                    className={`w-full p-4 rounded-2xl border text-left text-xs sm:text-sm font-semibold flex items-start space-x-3 transition-all ${
                      isCorrectOpt
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold'
                        : isWrongSelection
                        ? 'bg-rose-50 border-rose-300 text-rose-950 font-bold'
                        : isSelected
                        ? 'bg-brand-50 border-brand-500 text-brand-950 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                        isCorrectOpt
                          ? 'bg-emerald-600 text-white'
                          : isWrongSelection
                          ? 'bg-rose-600 text-white'
                          : isSelected
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {displayLabel}
                    </span>
                    <span className="flex-1 pt-0.5">
                      <MathRenderer text={opt.option_text} />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Evaluation & Explanation Panel */}
            {isSubmitted && evalResult && (
              <div
                className={`p-5 rounded-2xl border space-y-3 animate-in fade-in ${
                  evalResult.is_correct
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-rose-50/70 border-rose-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {evalResult.is_correct ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                    <span
                      className={`font-black text-xs sm:text-sm ${
                        evalResult.is_correct ? 'text-emerald-900' : 'text-rose-900'
                      }`}
                    >
                      {evalResult.is_correct ? 'Correct Answer!' : 'Incorrect'}
                    </span>
                  </div>

                  <span className="text-[11px] font-bold text-slate-600">
                    {evalResult.mastered
                      ? '🎉 Question Mastered!'
                      : evalResult.is_correct
                      ? `Advanced to Level ${evalResult.revision_level} (Next review scheduled)`
                      : 'Reset to Level 0 (Review again tomorrow)'}
                  </span>
                </div>

                <div className="text-xs text-slate-700 leading-relaxed border-t border-slate-200/60 pt-2 space-y-1">
                  <strong className="block text-slate-900">Step-by-Step Explanation:</strong>
                  <MathRenderer text={evalResult.explanation || 'Refer to key concepts.'} />
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
              {!isSubmitted ? (
                <button
                  type="button"
                  disabled={!selectedOption || submitting}
                  onClick={handleSubmitCurrent}
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all flex items-center space-x-2 cursor-pointer"
                >
                  <span>{submitting ? 'Evaluating...' : 'Check Answer'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md transition-all flex items-center space-x-2 cursor-pointer"
                >
                  <span>{currentIndex + 1 < totalQ ? 'Next Question' : 'View Results'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Session Completed Screen
  if (isDrilling && isSessionComplete) {
    const totalAnswered = sessionResults.length;
    const correctCount = sessionResults.filter((r) => r.isCorrect).length;
    const accuracy = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;
    const masteredInSession = sessionResults.filter((r) => r.mastered).length;

    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 pt-12">
        <div className="max-w-md mx-auto px-4 text-center space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
            <Award className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black text-slate-900">Revision Complete 🎯</h2>
            <p className="text-xs text-slate-500">
              Your recall intervals have been updated based on your performance.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-2xl font-black text-slate-900">{correctCount} / {totalAnswered}</span>
                <span className="block text-[10px] font-bold text-slate-500 uppercase mt-1">Score</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-2xl font-black text-emerald-600">{accuracy}%</span>
                <span className="block text-[10px] font-bold text-slate-500 uppercase mt-1">Accuracy</span>
              </div>
            </div>

            <div className="text-xs text-slate-600 space-y-1 text-left bg-slate-50/60 p-4 rounded-2xl border border-slate-100">
              <p>• <strong>{correctCount} questions</strong> advanced to the next spaced interval.</p>
              {totalAnswered - correctCount > 0 && (
                <p>• <strong>{totalAnswered - correctCount} questions</strong> need another review tomorrow.</p>
              )}
              {masteredInSession > 0 && (
                <p className="text-emerald-700 font-bold">• 🎉 {masteredInSession} questions reached Mastered status!</p>
              )}
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <Link
              href="/dashboard"
              className="w-full py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center space-x-2"
            >
              <span>Back to Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              onClick={() => setIsDrilling(false)}
              className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
            >
              Review Revision Center
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main Revision Center Hub
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* Hero Header */}
      <section className="bg-white border-b border-slate-200 pt-8 pb-10 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href="/dashboard" className="hover:text-slate-900 transition-colors">Dashboard</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold">Spaced Revision Center</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold">
                <RotateCcw className="w-3.5 h-3.5" />
                <span>ACTIVE RECALL ENGINE</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Spaced Revision Center 🧠
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
                Convert previous mistakes into long-term memory with scheduled interval repetitions (1d → 3d → 7d → 14d → 30d).
              </p>
            </div>

            {dueQuestions.length > 0 && (
              <button
                onClick={handleStartDrill}
                className="px-6 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md flex items-center justify-center space-x-2 shrink-0 transition-all cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-white" />
                <span>Start Revision ({dueQuestions.length} Due)</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        {/* Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Due Today</span>
            <div className="text-2xl font-black text-slate-900">{stats.dueTodayCount} Qs</div>
            <span className="text-[10px] text-brand-600 font-semibold">
              {stats.dueTodayCount > 0 ? 'Ready for recall' : 'All caught up!'}
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Overdue</span>
            <div className="text-2xl font-black text-amber-600">{stats.overdueCount} Qs</div>
            <span className="text-[10px] text-slate-400 font-medium">Pending &gt;24 hrs</span>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Repeated Mistakes</span>
            <div className="text-2xl font-black text-rose-600">{stats.repeatedMistakesCount} Qs</div>
            <span className="text-[10px] text-rose-700 font-semibold">Failed 2+ times</span>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Mastered</span>
            <div className="text-2xl font-black text-emerald-600">{stats.masteredCount} Qs</div>
            <span className="text-[10px] text-emerald-700 font-semibold">Graduated 30d cycle</span>
          </div>
        </div>

        {/* Due Questions List */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Questions in Revision Queue</h3>
              <p className="text-xs text-slate-500">
                Sorted by repeat failure count and interval due timestamp
              </p>
            </div>
            {dueQuestions.length > 0 && (
              <button
                onClick={handleStartDrill}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                Launch Drill
              </button>
            )}
          </div>

          {dueQuestions.length > 0 ? (
            <div className="space-y-3">
              {dueQuestions.map((item) => (
                <div
                  key={item.revision_id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <span className="font-extrabold text-slate-700 bg-slate-200/80 px-2 py-0.5 rounded text-[10px]">
                        {item.question.subject?.name || 'General'}
                      </span>
                      {item.question.topic?.name && (
                        <span className="text-slate-500 text-[10px] font-bold">
                          • {item.question.topic.name}
                        </span>
                      )}
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-brand-100 text-brand-800">
                        Level {item.revision_level}
                      </span>
                      {item.times_failed >= 2 && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                          Failed {item.times_failed}x
                        </span>
                      )}
                    </div>

                    <div className="font-bold text-slate-900 line-clamp-2">
                      <MathRenderer text={item.question.question_text} />
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center space-x-3">
                    <span className="text-[11px] font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                      Due Today
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h4 className="font-black text-slate-900">You are completely caught up!</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {stats.nextDueAt
                  ? `Next spaced revision is scheduled for ${new Date(stats.nextDueAt).toLocaleDateString()}.`
                  : 'Take mock tests or PYQ drills to add new mistake items to your revision cycle.'}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
